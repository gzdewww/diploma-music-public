package org.diplom.backend.notifications;

import jakarta.persistence.Column;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Entity
@Table(name = "notifications")
class NotificationEntity {
    @Id
    public String id;
    @Column(name = "user_id")
    public String userId;
    public String type;
    public String title;
    public String description;
    @Column(name = "action_path")
    public String actionPath;
    @Column(name = "is_read")
    public Boolean isRead;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}

interface NotificationRepository extends JpaRepository<NotificationEntity, String> {
    List<NotificationEntity> findByUserIdOrderByCreatedAtDesc(String userId);
}

record NotificationDto(
    String id,
    String userId,
    String type,
    String title,
    String description,
    String actionPath,
    Boolean isRead,
    String createdAt
) {}

@Service
public class NotificationsService {

    private final NotificationRepository repo;
    private final NotificationEventProducer eventProducer;
    private final NotificationsSocketGateway socketGateway;

    NotificationsService(
        NotificationRepository repo,
        NotificationEventProducer eventProducer,
        NotificationsSocketGateway socketGateway
    ) {
        this.repo = repo;
        this.eventProducer = eventProducer;
        this.socketGateway = socketGateway;
    }

    public List<NotificationDto> list(String userId) {
        return repo.findByUserIdOrderByCreatedAtDesc(userId)
            .stream()
            .map(this::toDto)
            .toList();
    }

    public NotificationDto createAndDispatch(String userId, String type, String title, String description, String actionPath) {
        NotificationEntity entity = new NotificationEntity();
        entity.id = UUID.randomUUID().toString();
        entity.userId = userId;
        entity.type = type;
        entity.title = title;
        entity.description = description;
        entity.actionPath = actionPath;
        entity.isRead = Boolean.FALSE;
        entity.createdAt = OffsetDateTime.now();
        repo.save(entity);

        NotificationDto created = toDto(entity);
        socketGateway.push(created);
        eventProducer.sendMailEvent(created);
        return created;
    }

    public void markRead(String userId, String notificationId) {
        repo.findById(notificationId)
            .filter(entity -> entity.userId.equals(userId))
            .ifPresent(entity -> {
                entity.isRead = true;
                repo.save(entity);
            });
    }

    public void markAllRead(String userId) {
        repo.findByUserIdOrderByCreatedAtDesc(userId).forEach(entity -> {
            entity.isRead = true;
            repo.save(entity);
        });
    }

    private NotificationDto toDto(NotificationEntity entity) {
        return new NotificationDto(
            entity.id,
            entity.userId,
            entity.type,
            entity.title,
            entity.description,
            entity.actionPath,
            entity.isRead,
            entity.createdAt.toString()
        );
    }
}

@RestController
@RequestMapping("/api/notifications")
class NotificationsController {

    private final NotificationsService service;

    NotificationsController(NotificationsService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<NotificationDto>> list(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId
    ) {
        return new ApiResponse<>(service.list(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId)));
    }

    @PatchMapping("/{notificationId}/read")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<Boolean> markRead(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @PathVariable String notificationId
    ) {
        service.markRead(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId), notificationId);
        return new ApiResponse<>(Boolean.TRUE);
    }

    @PatchMapping("/read-all")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<Boolean> markAllRead(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId
    ) {
        service.markAllRead(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId));
        return new ApiResponse<>(Boolean.TRUE);
    }
}
