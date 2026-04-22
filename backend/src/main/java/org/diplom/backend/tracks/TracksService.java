package org.diplom.backend.tracks;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class TracksService {

    private final TrackRepository trackRepository;
    private final JdbcTemplate jdbcTemplate;

    public TracksService(TrackRepository trackRepository, JdbcTemplate jdbcTemplate) {
        this.trackRepository = trackRepository;
        this.jdbcTemplate = jdbcTemplate;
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
        Map<String, TrackPopularityMetrics> popularityMetricsByTrackId = resolvePopularityMetricsByTrackId();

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
            .sorted(resolveSort(sort, popularityMetricsByTrackId))
            .toList();

        int from = (safePage - 1) * safePageSize;
        int to = Math.min(from + safePageSize, sorted.size());
        List<TrackDtos.TrackSummary> items = from >= sorted.size()
            ? List.of()
            : sorted.subList(from, to).stream()
                .map(track -> toSummary(track, popularityMetricsByTrackId))
                .toList();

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
        return toSummary(entity, resolvePopularityMetricsByTrackId());
    }

    public TrackDtos.TrackSummary getById(String id) {
        Map<String, TrackPopularityMetrics> popularityMetricsByTrackId = resolvePopularityMetricsByTrackId();
        return trackRepository.findById(id)
            .map(track -> toSummary(track, popularityMetricsByTrackId))
            .orElseThrow();
    }

    public TrackDtos.TrackSummary updateLifecycle(String id, String lifecycleStatus) {
        TrackEntity entity = trackRepository.findById(id).orElseThrow();
        entity.setLifecycleStatus(lifecycleStatus);
        trackRepository.save(entity);
        return toSummary(entity, resolvePopularityMetricsByTrackId());
    }

    private TrackDtos.TrackSummary toSummary(TrackEntity entity, Map<String, TrackPopularityMetrics> popularityMetricsByTrackId) {
        TrackPopularityMetrics metrics = popularityMetricsByTrackId.getOrDefault(entity.getId(), TrackPopularityMetrics.EMPTY);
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
            entity.getCreatedAt().toString(),
            metrics.likesCount(),
            metrics.purchasesCount()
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

    private Comparator<TrackEntity> resolveSort(String sort, Map<String, TrackPopularityMetrics> popularityMetricsByTrackId) {
        if ("price_asc".equals(sort)) {
            return Comparator.comparing(TrackEntity::getBasicPrice, Comparator.nullsLast(Comparator.naturalOrder()));
        }
        if ("price_desc".equals(sort)) {
            return Comparator.comparing(TrackEntity::getBasicPrice, Comparator.nullsLast(Comparator.reverseOrder()));
        }
        if ("popular".equals(sort)) {
            return Comparator
                .comparingLong((TrackEntity track) -> metricFor(track.getId(), popularityMetricsByTrackId).purchasesCount())
                .reversed()
                .thenComparing(
                    Comparator.comparingLong(
                        (TrackEntity track) -> metricFor(track.getId(), popularityMetricsByTrackId).likesCount()
                    ).reversed()
                )
                .thenComparing(TrackEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(TrackEntity::getId, Comparator.nullsLast(Comparator.reverseOrder()));
        }
        return Comparator.comparing(TrackEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
    }

    private Map<String, TrackPopularityMetrics> resolvePopularityMetricsByTrackId() {
        Map<String, TrackPopularityMetrics> metrics = new HashMap<>();

        jdbcTemplate.query(
            """
            select l.track_id as trackId, cast(count(*) as bigint) as likesCount
            from likes l
            group by l.track_id
            """,
            rs -> {
                String trackId = rs.getString("trackId");
                long likesCount = rs.getLong("likesCount");
                TrackPopularityMetrics existing = metrics.getOrDefault(trackId, TrackPopularityMetrics.EMPTY);
                metrics.put(trackId, new TrackPopularityMetrics(existing.purchasesCount(), likesCount));
            }
        );

        jdbcTemplate.query(
            """
            select l.track_id as trackId, cast(count(*) as bigint) as purchasesCount
            from licenses l
            group by l.track_id
            """,
            rs -> {
                String trackId = rs.getString("trackId");
                long purchasesCount = rs.getLong("purchasesCount");
                TrackPopularityMetrics existing = metrics.getOrDefault(trackId, TrackPopularityMetrics.EMPTY);
                metrics.put(trackId, new TrackPopularityMetrics(purchasesCount, existing.likesCount()));
            }
        );

        return metrics;
    }

    private TrackPopularityMetrics metricFor(String trackId, Map<String, TrackPopularityMetrics> popularityMetricsByTrackId) {
        return popularityMetricsByTrackId.getOrDefault(trackId, TrackPopularityMetrics.EMPTY);
    }

    private record TrackPopularityMetrics(long purchasesCount, long likesCount) {
        private static final TrackPopularityMetrics EMPTY = new TrackPopularityMetrics(0L, 0L);
    }
}
