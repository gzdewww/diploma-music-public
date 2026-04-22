package org.diplom.backend.notifications;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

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
