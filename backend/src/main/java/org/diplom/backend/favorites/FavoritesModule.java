package org.diplom.backend.favorites;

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
@Table(name = "favorites")
class FavoriteEntity {
    @Id
    public String id;
    public String userId;
    public String trackId;
    public OffsetDateTime createdAt;
}

interface FavoriteRepository extends JpaRepository<FavoriteEntity, String> {
    List<FavoriteEntity> findByUserId(String userId);
    boolean existsByUserIdAndTrackId(String userId, String trackId);
    void deleteByUserIdAndTrackId(String userId, String trackId);
}

record FavoriteDto(String id, String userId, String trackId, String createdAt) {}

@Service
class FavoritesService {

    private final FavoriteRepository repo;

    FavoritesService(FavoriteRepository repo) {
        this.repo = repo;
    }

    List<FavoriteDto> byUser(String userId) {
        return repo.findByUserId(userId).stream()
            .map(f -> new FavoriteDto(f.id, f.userId, f.trackId, f.createdAt.toString()))
            .toList();
    }

    List<FavoriteDto> add(String userId, String trackId) {
        if (!repo.existsByUserIdAndTrackId(userId, trackId)) {
            FavoriteEntity entity = new FavoriteEntity();
            entity.id = UUID.randomUUID().toString();
            entity.userId = userId;
            entity.trackId = trackId;
            entity.createdAt = OffsetDateTime.now();
            repo.save(entity);
        }
        return byUser(userId);
    }

    List<FavoriteDto> remove(String userId, String trackId) {
        repo.deleteByUserIdAndTrackId(userId, trackId);
        return byUser(userId);
    }
}

@RestController
@RequestMapping("/api/favorites")
class FavoritesController {

    private final FavoritesService service;

    FavoritesController(FavoritesService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<FavoriteDto>> list(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId
    ) {
        return new ApiResponse<>(service.byUser(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId)));
    }

    @GetMapping("/toggle")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<List<FavoriteDto>> toggle(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @RequestParam String trackId,
        @RequestParam(defaultValue = "true") boolean favorite
    ) {
        String userId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId);
        return new ApiResponse<>(favorite ? service.add(userId, trackId) : service.remove(userId, trackId));
    }

    @DeleteMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<List<FavoriteDto>> remove(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @RequestParam String trackId
    ) {
        String userId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId);
        return new ApiResponse<>(service.remove(userId, trackId));
    }
}
