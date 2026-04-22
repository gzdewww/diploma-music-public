package org.diplom.backend.comments;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.notifications.NotificationsService;
import org.diplom.backend.security.AppRole;
import org.diplom.backend.tracks.TrackRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class CommentsService {

    private final CommentRepository repo;
    private final TrackRepository tracks;
    private final NotificationsService notificationsService;

    CommentsService(CommentRepository repo, TrackRepository tracks, NotificationsService notificationsService) {
        this.repo = repo;
        this.tracks = tracks;
        this.notificationsService = notificationsService;
    }

    List<CommentDto> byTrack(String trackId) {
        return repo.findByTrackIdOrderByCreatedAtAsc(trackId).stream().map(this::toDto).toList();
    }

    CommentDto create(CommentDto dto) {
        validateProducerReplyOwnership(dto);

        CommentEntity entity = new CommentEntity();
        entity.id = UUID.randomUUID().toString();
        entity.trackId = dto.trackId();
        entity.parentId = dto.parentId();
        entity.authorId = dto.authorId();
        entity.authorRole = dto.authorRole();
        entity.content = dto.content();
        entity.createdAt = OffsetDateTime.now();
        repo.save(entity);
        pushNotificationForComment(entity);

        return toDto(entity);
    }

    private CommentDto toDto(CommentEntity entity) {
        return new CommentDto(
            entity.id,
            entity.trackId,
            entity.parentId,
            entity.authorId,
            entity.authorRole,
            entity.content,
            entity.createdAt.toString()
        );
    }

    private void pushNotificationForComment(CommentEntity entity) {
        boolean producerReply = AppRole.PRODUCER.name().equalsIgnoreCase(entity.authorRole)
            && entity.parentId != null
            && !entity.parentId.isBlank();

        if (producerReply) {
            repo.findById(entity.parentId).ifPresent(parent -> {
                if (!parent.authorId.equals(entity.authorId)) {
                    notificationsService.createAndDispatch(
                        parent.authorId,
                        "COMMENT",
                        "Ответ продюсера",
                        "Продюсер ответил на ваш комментарий к треку.",
                        "/tracks/" + entity.trackId
                    );
                }
            });
            return;
        }

        String producerId = tracks.findById(entity.trackId).map(track -> track.getProducerId()).orElse(null);
        if (producerId != null && !producerId.equals(entity.authorId)) {
            notificationsService.createAndDispatch(
                producerId,
                "COMMENT",
                "Новый комментарий к треку",
                "Пользователь оставил комментарий к вашему треку.",
                "/tracks/" + entity.trackId
            );
        }
    }

    private void validateProducerReplyOwnership(CommentDto dto) {
        boolean producerReply = AppRole.PRODUCER.name().equalsIgnoreCase(dto.authorRole())
            && dto.parentId() != null
            && !dto.parentId().isBlank();

        if (!producerReply) {
            return;
        }

        CommentEntity parent = repo.findById(dto.parentId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent comment not found"));
        if (!parent.trackId.equals(dto.trackId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent comment belongs to another track");
        }

        String trackOwnerId = tracks.findById(dto.trackId())
            .map(t -> t.getProducerId())
            .orElse(null);

        if (trackOwnerId == null || !trackOwnerId.equals(dto.authorId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Producer can reply only to own track comments");
        }
    }
}
