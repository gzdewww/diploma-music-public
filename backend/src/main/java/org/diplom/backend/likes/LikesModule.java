package org.diplom.backend.likes;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Entity
@Table(name = "likes")
class LikeEntity {
    @Id
    public String id;
    public String trackId;
    public String userId;
    public OffsetDateTime createdAt;
}

interface LikeRepository extends JpaRepository<LikeEntity, String> {
    List<LikeEntity> findByTrackId(String trackId);
    List<LikeEntity> findByUserId(String userId);
    boolean existsByTrackIdAndUserId(String trackId, String userId);
    void deleteByTrackIdAndUserId(String trackId, String userId);
}

record LikeDto(String id, String trackId, String userId, String createdAt) {}
record TrackLikeStatsDto(String trackId, long likesCount, boolean likedByUser) {}

@Service
class LikesService {

    private final LikeRepository repo;

    LikesService(LikeRepository repo) {
        this.repo = repo;
    }

    TrackLikeStatsDto like(String trackId, String userId) {
        if (!repo.existsByTrackIdAndUserId(trackId, userId)) {
            LikeEntity entity = new LikeEntity();
            entity.id = UUID.randomUUID().toString();
            entity.trackId = trackId;
            entity.userId = userId;
            entity.createdAt = OffsetDateTime.now();
            repo.save(entity);
        }
        return stats(trackId, userId);
    }

    TrackLikeStatsDto unlike(String trackId, String userId) {
        repo.deleteByTrackIdAndUserId(trackId, userId);
        return stats(trackId, userId);
    }

    List<LikeDto> byTrack(String trackId) {
        return repo.findByTrackId(trackId).stream()
            .map(l -> new LikeDto(l.id, l.trackId, l.userId, l.createdAt.toString()))
            .toList();
    }

    List<LikeDto> byUser(String userId) {
        return repo.findByUserId(userId).stream()
            .map(l -> new LikeDto(l.id, l.trackId, l.userId, l.createdAt.toString()))
            .toList();
    }

    private TrackLikeStatsDto stats(String trackId, String userId) {
        List<LikeEntity> likes = repo.findByTrackId(trackId);
        boolean likedByUser = likes.stream().anyMatch(l -> l.userId.equals(userId));
        return new TrackLikeStatsDto(trackId, likes.size(), likedByUser);
    }
}

@RestController
@RequestMapping("/api/likes")
class LikesController {

    private final LikesService service;

    LikesController(LikesService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<LikeDto>> list(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String trackId,
        @RequestParam(required = false) String targetUserId
    ) {
        if (trackId != null && !trackId.isBlank()) {
            return new ApiResponse<>(service.byTrack(trackId));
        }
        String userId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId);
        return new ApiResponse<>(service.byUser(userId));
    }

    @GetMapping("/toggle")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<TrackLikeStatsDto> like(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @RequestParam String trackId,
        @RequestParam(defaultValue = "true") boolean liked
    ) {
        String userId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId);
        return new ApiResponse<>(liked ? service.like(trackId, userId) : service.unlike(trackId, userId));
    }

    @DeleteMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<TrackLikeStatsDto> unlike(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @RequestParam String trackId
    ) {
        String userId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId);
        return new ApiResponse<>(service.unlike(trackId, userId));
    }
}
