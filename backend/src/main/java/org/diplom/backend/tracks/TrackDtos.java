package org.diplom.backend.tracks;

import java.math.BigDecimal;
import java.util.List;

public class TrackDtos {

    public record TrackSummary(
        String id,
        String title,
        String producerDisplayName,
        String producerId,
        String coverUrl,
        List<String> genres,
        Integer bpm,
        String key,
        List<String> tags,
        String previewUrl,
        Prices prices,
        String lifecycleStatus,
        String createdAt,
        Long likesCount,
        Long purchasesCount,
        Boolean exclusiveSold
    ) {}

    public record Prices(BigDecimal basic, BigDecimal premium, BigDecimal exclusive) {}

    public record CatalogPage(
        List<TrackSummary> items,
        Integer page,
        Integer pageSize,
        Long total
    ) {}

    public record TrackLifecycleRequest(String lifecycleStatus) {}

    public record TrackFileDuplicateResponse(Boolean duplicate) {}

    public record TrackCreateRequest(
        String producerId,
        String title,
        Integer bpm,
        String key,
        List<String> genres,
        List<String> tags,
        String previewObjectId,
        String previewSha256,
        String stemsObjectId,
        String coverObjectId,
        BigDecimal basicPrice,
        BigDecimal premiumPrice,
        BigDecimal exclusivePrice,
        Boolean publishNow
    ) {}
}
