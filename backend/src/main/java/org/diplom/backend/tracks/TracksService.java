package org.diplom.backend.tracks;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class TracksService {

    private final TrackRepository trackRepository;

    public TracksService(TrackRepository trackRepository) {
        this.trackRepository = trackRepository;
    }

    public TrackDtos.CatalogPage getCatalog(
        Integer page,
        Integer pageSize,
        String q,
        String genre,
        String sort,
        Integer periodDays,
        String producerName,
        Integer bpmMin,
        Integer bpmMax,
        String keyQuery,
        String uploadedFrom,
        String uploadedTo,
        Double priceMin,
        Double priceMax
    ) {
        int safePage = page == null || page < 1 ? 1 : page;
        int safePageSize = pageSize == null || pageSize < 1 ? 12 : Math.min(pageSize, 120);

        OffsetDateTime uploadedFromBoundary = parseDateStart(uploadedFrom);
        OffsetDateTime uploadedToBoundary = parseDateEnd(uploadedTo);
        OffsetDateTime periodBoundary = periodDays != null && periodDays > 0
            ? OffsetDateTime.now().minusDays(periodDays)
            : null;

        List<TrackEntity> sorted = trackRepository.findAll().stream()
            .filter(t -> containsIgnoreCase(t.getTitle(), q))
            .filter(t -> genre == null || genre.isBlank() || containsDelimitedValue(t.getGenres(), genre))
            .filter(t -> producerName == null || producerName.isBlank() || containsIgnoreCase(t.getProducerDisplayName(), producerName))
            .filter(t -> keyQuery == null || keyQuery.isBlank() || containsIgnoreCase(t.getKey(), keyQuery))
            .filter(t -> bpmMin == null || (t.getBpm() != null && t.getBpm() >= bpmMin))
            .filter(t -> bpmMax == null || (t.getBpm() != null && t.getBpm() <= bpmMax))
            .filter(t -> priceMin == null || (t.getBasicPrice() != null && t.getBasicPrice().doubleValue() >= priceMin))
            .filter(t -> priceMax == null || (t.getBasicPrice() != null && t.getBasicPrice().doubleValue() <= priceMax))
            .filter(t -> uploadedFromBoundary == null || (t.getCreatedAt() != null && !t.getCreatedAt().isBefore(uploadedFromBoundary)))
            .filter(t -> uploadedToBoundary == null || (t.getCreatedAt() != null && !t.getCreatedAt().isAfter(uploadedToBoundary)))
            .filter(t -> periodBoundary == null || (t.getCreatedAt() != null && !t.getCreatedAt().isBefore(periodBoundary)))
            .sorted(resolveSort(sort))
            .toList();

        int from = (safePage - 1) * safePageSize;
        int to = Math.min(from + safePageSize, sorted.size());
        List<TrackDtos.TrackSummary> items = from >= sorted.size()
            ? List.of()
            : sorted.subList(from, to).stream().map(this::toSummary).toList();

        return new TrackDtos.CatalogPage(items, safePage, safePageSize, (long) sorted.size());
    }

    public TrackDtos.TrackSummary create(TrackDtos.TrackCreateRequest req) {
        TrackEntity entity = new TrackEntity();
        entity.setId(UUID.randomUUID().toString());
        entity.setTitle(req.title());
        entity.setProducerDisplayName("producer.placeholder");
        entity.setProducerId(req.producerId());
        entity.setGenres(String.join(",", req.genres()));
        entity.setBpm(req.bpm());
        entity.setKey(req.key());
        entity.setTags(String.join(",", req.tags()));
        entity.setPreviewUrl("/preview/" + entity.getId());
        entity.setBasicPrice(req.basicPrice());
        entity.setPremiumPrice(req.premiumPrice());
        entity.setExclusivePrice(req.exclusivePrice());
        entity.setLifecycleStatus(Boolean.TRUE.equals(req.publishNow()) ? "PUBLISHED" : "DRAFT");
        entity.setCreatedAt(OffsetDateTime.now());
        trackRepository.save(entity);
        return toSummary(entity);
    }

    public TrackDtos.TrackSummary getById(String id) {
        return trackRepository.findById(id).map(this::toSummary).orElseThrow();
    }

    public TrackDtos.TrackSummary updateLifecycle(String id, String lifecycleStatus) {
        TrackEntity entity = trackRepository.findById(id).orElseThrow();
        entity.setLifecycleStatus(lifecycleStatus);
        trackRepository.save(entity);
        return toSummary(entity);
    }

    private TrackDtos.TrackSummary toSummary(TrackEntity entity) {
        return new TrackDtos.TrackSummary(
            entity.getId(),
            entity.getTitle(),
            entity.getProducerDisplayName(),
            entity.getProducerId(),
            split(entity.getGenres()),
            entity.getBpm(),
            entity.getKey(),
            split(entity.getTags()),
            entity.getPreviewUrl(),
            new TrackDtos.Prices(entity.getBasicPrice(), entity.getPremiumPrice(), entity.getExclusivePrice()),
            entity.getLifecycleStatus(),
            entity.getCreatedAt().toString()
        );
    }

    private List<String> split(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        return Arrays.stream(value.split(",")).map(String::trim).toList();
    }

    private boolean containsIgnoreCase(String source, String query) {
        if (query == null || query.isBlank()) {
            return true;
        }
        if (source == null) {
            return false;
        }
        return source.toLowerCase().contains(query.toLowerCase());
    }

    private boolean containsDelimitedValue(String source, String candidate) {
        if (candidate == null || candidate.isBlank()) {
            return true;
        }
        return split(source).stream().anyMatch(item -> item.equalsIgnoreCase(candidate));
    }

    private OffsetDateTime parseDateStart(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return OffsetDateTime.parse(value + "T00:00:00Z");
    }

    private OffsetDateTime parseDateEnd(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return OffsetDateTime.parse(value + "T23:59:59.999Z");
    }

    private Comparator<TrackEntity> resolveSort(String sort) {
        if ("price_asc".equals(sort)) {
            return Comparator.comparing(TrackEntity::getBasicPrice, Comparator.nullsLast(Comparator.naturalOrder()));
        }
        if ("price_desc".equals(sort)) {
            return Comparator.comparing(TrackEntity::getBasicPrice, Comparator.nullsLast(Comparator.reverseOrder()));
        }
        if ("popular".equals(sort)) {
            return Comparator.comparing(TrackEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(TrackEntity::getId, Comparator.nullsLast(Comparator.reverseOrder()));
        }
        return Comparator.comparing(TrackEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
    }
}
