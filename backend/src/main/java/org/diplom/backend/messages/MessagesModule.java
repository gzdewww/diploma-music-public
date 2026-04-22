package org.diplom.backend.messages;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.security.Principal;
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
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Entity
@Table(name = "messages")
class MessageEntity {
    @Id
    public String id;
    @Column(name = "chat_id")
    public String chatId;
    @Column(name = "sender_id")
    public String senderId;
    @Column(name = "recipient_id")
    public String recipientId;
    public String content;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}

interface MessageRepository extends JpaRepository<MessageEntity, String> {
    List<MessageEntity> findByChatIdOrderByCreatedAtAsc(String chatId);
}

record MessageDto(String id, String chatId, String senderId, String recipientId, String content, String createdAt) {}
record WsSendMessageRequest(String recipientId, String content) {}

@Service
class MessagesService {

    private final MessageRepository repo;

    MessagesService(MessageRepository repo) {
        this.repo = repo;
    }

    List<MessageDto> history(String userId, String withUserId) {
        return repo.findByChatIdOrderByCreatedAtAsc(buildChatId(userId, withUserId)).stream().map(this::toDto).toList();
    }

    MessageDto saveMessage(String senderId, String recipientId, String content) {
        MessageEntity entity = new MessageEntity();
        entity.id = UUID.randomUUID().toString();
        entity.chatId = buildChatId(senderId, recipientId);
        entity.senderId = senderId;
        entity.recipientId = recipientId;
        entity.content = content;
        entity.createdAt = OffsetDateTime.now();
        repo.save(entity);
        return toDto(entity);
    }

    private MessageDto toDto(MessageEntity entity) {
        return new MessageDto(entity.id, entity.chatId, entity.senderId, entity.recipientId, entity.content, entity.createdAt.toString());
    }

    private String buildChatId(String left, String right) {
        return left.compareTo(right) <= 0 ? left + ":" + right : right + ":" + left;
    }
}

@RestController
@RequestMapping("/api/messages")
class MessagesController {
    private final MessagesService service;

    MessagesController(MessagesService service) {
        this.service = service;
    }

    @GetMapping("/history")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<MessageDto>> history(@CurrentSessionPrincipal SessionPrincipal principal, @RequestParam String withUserId) {
        String userId = SessionPrincipalHelper.principalId(principal);
        return new ApiResponse<>(service.history(userId, withUserId));
    }

    @GetMapping("/send")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<MessageDto> send(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam String recipientId,
        @RequestParam String content
    ) {
        String userId = SessionPrincipalHelper.principalId(principal);
        return new ApiResponse<>(service.saveMessage(userId, recipientId, content));
    }
}

@Controller
class MessagesSocketController {

    private final MessagesService service;
    private final SimpMessagingTemplate template;

    MessagesSocketController(MessagesService service, SimpMessagingTemplate template) {
        this.service = service;
        this.template = template;
    }

    @MessageMapping("/chat.private")
    public void sendPrivateMessage(WsSendMessageRequest request, Principal principal) {
        String senderId = principal.getName();
        MessageDto message = service.saveMessage(senderId, request.recipientId(), request.content());
        template.convertAndSendToUser(request.recipientId(), "/queue/messages", message);
        template.convertAndSendToUser(senderId, "/queue/messages", message);
    }
}
