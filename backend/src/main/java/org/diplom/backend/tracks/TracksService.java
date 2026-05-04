package org.diplom.backend.tracks;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.auth.SessionPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TracksService {

    private static final Set<String> MUSIC_KEYS = Set.of(
        "C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B",
        "Cm", "C#m", "Dbm", "Dm", "D#m", "Ebm", "Em", "Fm", "F#m", "Gbm", "Gm", "G#m", "Abm", "Am", "A#m", "Bbm", "Bm"
    );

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

    public Boolean hasDuplicatePreview(String sha256) {
        if (StringUtils.isBlank(sha256)) {
            return false;
        }

        return trackRepository.existsByPreviewSha256(sha256.trim());
    }

    public TrackDtos.TrackSummary create(TrackDtos.TrackCreateRequest req, SessionPrincipal principal) {
        validateCreateRequest(req);

        List<String> genres = resolveKnownGenres(normalizeValues(req.genres()));
        List<String> tags = normalizeValues(req.tags());
        String previewSha256 = req.previewSha256().trim();
        if (trackRepository.existsByPreviewSha256(previewSha256)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Такой аудиофайл уже загружен на платформу.");
        }

        TrackEntity entity = new TrackEntity();
        entity.setId(UUID.randomUUID().toString());
        entity.setTitle(req.title().trim());
        entity.setProducerDisplayName(principal.getDisplayName());
        entity.setProducerId(principal.getId().toString());
        entity.setGenres(String.join(",", genres));
        entity.setBpm(req.bpm());
        entity.setKey(req.key().trim());
        entity.setTags(String.join(",", tags));
        entity.setPreviewObjectId(req.previewObjectId().trim());
        entity.setPreviewSha256(previewSha256);
        entity.setStemsObjectId(StringUtils.trimToNull(req.stemsObjectId()));
        entity.setCoverObjectId(StringUtils.trimToNull(req.coverObjectId()));
        entity.setPreviewUrl("/api/files/" + entity.getPreviewObjectId());
        if (StringUtils.isNotBlank(entity.getCoverObjectId())) {
            entity.setCoverUrl("/api/files/" + entity.getCoverObjectId());
        }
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
            entity.getCoverUrl(),
            split(entity.getGenres()),
            entity.getBpm(),
            entity.getKey(),
            split(entity.getTags()),
            entity.getPreviewUrl(),
            new TrackDtos.Prices(entity.getBasicPrice(), entity.getPremiumPrice(), entity.getExclusivePrice()),
            entity.getLifecycleStatus(),
            entity.getCreatedAt().toString(),
            metrics.likesCount(),
            metrics.purchasesCount(),
            metrics.exclusiveSold()
        );
    }

    private List<String> split(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        return Arrays.stream(value.split(",")).map(String::trim).toList();
    }

    private List<String> normalizeValues(List<String> values) {
        if (values == null) {
            return List.of();
        }

        return values.stream()
            .map(StringUtils::trimToEmpty)
            .filter(StringUtils::isNotBlank)
            .distinct()
            .toList();
    }

    private void validateCreateRequest(TrackDtos.TrackCreateRequest req) {
        if (req == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Данные трека обязательны.");
        }

        if (StringUtils.isBlank(req.title())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Название трека обязательно.");
        }

        if (req.bpm() == null || req.bpm() < 40 || req.bpm() > 220) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "BPM должен быть в диапазоне 40-220.");
        }

        if (StringUtils.isBlank(req.key())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Тональность обязательна.");
        }

        if (!MUSIC_KEYS.contains(req.key().trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выберите тональность из справочника.");
        }

        if (normalizeValues(req.genres()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выберите хотя бы один жанр.");
        }

        if (normalizeValues(req.tags()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выберите хотя бы один тег.");
        }

        if (StringUtils.isBlank(req.previewObjectId()) || StringUtils.isBlank(req.previewSha256())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Preview-файл обязателен.");
        }

        if (req.basicPrice() == null || req.basicPrice().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Цена Basic должна быть больше 0.");
        }

        if (req.premiumPrice() == null || req.premiumPrice().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Цена Premium должна быть больше 0.");
        }

        if (req.exclusivePrice() == null || req.exclusivePrice().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Цена Exclusive должна быть больше 0.");
        }
    }

    private List<String> resolveKnownGenres(List<String> requestedGenres) {
        Map<String, String> knownGenresByKey = new HashMap<>();
        jdbcTemplate.query(
            "select name from genre",
            rs -> {
                String name = rs.getString("name");
                knownGenresByKey.put(normalizeReferenceKey(name), name);
            }
        );

        if (knownGenresByKey.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Справочник жанров пуст. Обновите справочник перед загрузкой трека.");
        }

        List<String> unknownGenres = requestedGenres.stream()
            .filter(genre -> !knownGenresByKey.containsKey(normalizeReferenceKey(genre)))
            .toList();

        if (!unknownGenres.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Выберите жанры из справочника: " + String.join(", ", unknownGenres)
            );
        }

        return requestedGenres.stream()
            .map(genre -> knownGenresByKey.get(normalizeReferenceKey(genre)))
            .distinct()
            .toList();
    }

    private String normalizeReferenceKey(String value) {
        return StringUtils.trimToEmpty(value).toLowerCase(Locale.ROOT);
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
                metrics.put(trackId, new TrackPopularityMetrics(existing.purchasesCount(), likesCount, existing.exclusiveSold()));
            }
        );

        jdbcTemplate.query(
            """
            select
              l.track_id as trackId,
              cast(count(*) as bigint) as purchasesCount,
              cast(sum(case when upper(l.license_type) = 'EXCLUSIVE' then 1 else 0 end) as bigint) as exclusiveCount
            from licenses l
            group by l.track_id
            """,
            rs -> {
                String trackId = rs.getString("trackId");
                long purchasesCount = rs.getLong("purchasesCount");
                long exclusiveCount = rs.getLong("exclusiveCount");
                TrackPopularityMetrics existing = metrics.getOrDefault(trackId, TrackPopularityMetrics.EMPTY);
                metrics.put(trackId, new TrackPopularityMetrics(purchasesCount, existing.likesCount(), exclusiveCount > 0));
            }
        );

        return metrics;
    }

    private TrackPopularityMetrics metricFor(String trackId, Map<String, TrackPopularityMetrics> popularityMetricsByTrackId) {
        return popularityMetricsByTrackId.getOrDefault(trackId, TrackPopularityMetrics.EMPTY);
    }

    private record TrackPopularityMetrics(long purchasesCount, long likesCount, boolean exclusiveSold) {
        private static final TrackPopularityMetrics EMPTY = new TrackPopularityMetrics(0L, 0L, false);
    }
}
