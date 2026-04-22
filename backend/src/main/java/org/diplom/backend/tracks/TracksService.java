package org.diplom.backend.tracks;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class TracksService {

    private final TrackRepository trackRepository;

    public TracksService(TrackRepository trackRepository) {
        this.trackRepository = trackRepository;
    }

    public List<TrackDtos.TrackSummary> getCatalog(String q) {
        return trackRepository.findAll().stream()
            .filter(t -> q == null || t.getTitle().toLowerCase().contains(q.toLowerCase()))
            .map(this::toSummary)
            .toList();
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
}
