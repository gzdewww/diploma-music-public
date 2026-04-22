package org.diplom.backend.messages;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.security.Principal;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.http.HttpStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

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
record SendMessageRequest(String recipientId, String content) {}

@Service
class MessagesService {
    private static final int MAX_CONTENT_LENGTH = 2_000;
    private static final Duration SEND_WINDOW = Duration.ofSeconds(10);
    private static final int MAX_MESSAGES_PER_WINDOW = 5;

    private final MessageRepository repo;
    private final Map<String, Deque<Instant>> sentAtByUserId = new ConcurrentHashMap<>();

    MessagesService(MessageRepository repo) {
        this.repo = repo;
    }

    List<MessageDto> history(String userId, String withUserId) {
        String sanitizedWithUserId = requireUserId(withUserId, "withUserId");
        String chatId = buildChatId(userId, sanitizedWithUserId);
        List<MessageDto> history = repo.findByChatIdOrderByCreatedAtAsc(chatId).stream().map(this::toDto).toList();
        boolean isParticipant = history.stream()
            .allMatch(message -> userId.equals(message.senderId()) || userId.equals(message.recipientId()));
        if (!isParticipant) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to this chat");
        }
        return history;
    }

    MessageDto saveMessage(String senderId, String recipientId, String content) {
        String sanitizedRecipientId = requireUserId(recipientId, "recipientId");
        String sanitizedContent = validateContent(content);
        checkRateLimit(senderId);

        MessageEntity entity = new MessageEntity();
        entity.id = UUID.randomUUID().toString();
        entity.chatId = buildChatId(senderId, sanitizedRecipientId);
        entity.senderId = senderId;
        entity.recipientId = sanitizedRecipientId;
        entity.content = sanitizedContent;
        entity.createdAt = OffsetDateTime.now();
        repo.save(entity);
        return toDto(entity);
    }

    private String requireUserId(String userId, String fieldName) {
        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, fieldName + " is required");
        }
        return userId.trim();
    }

    private String validateContent(String content) {
        if (content == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "content is required");
        }
        String sanitizedContent = content.trim();
        if (sanitizedContent.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "content cannot be empty");
        }
        if (sanitizedContent.length() > MAX_CONTENT_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "content is too long");
        }
        return sanitizedContent;
    }

    private void checkRateLimit(String userId) {
        Instant now = Instant.now();
        Deque<Instant> sentAt = sentAtByUserId.computeIfAbsent(userId, ignored -> new ArrayDeque<>());
        synchronized (sentAt) {
            while (!sentAt.isEmpty() && sentAt.peekFirst().isBefore(now.minus(SEND_WINDOW))) {
                sentAt.removeFirst();
            }
            if (sentAt.size() >= MAX_MESSAGES_PER_WINDOW) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many messages sent. Please retry later.");
            }
            sentAt.addLast(now);
        }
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

    @PostMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<MessageDto> create(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestBody SendMessageRequest request
    ) {
        String userId = SessionPrincipalHelper.principalId(principal);
        return new ApiResponse<>(service.saveMessage(userId, request.recipientId(), request.content()));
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
