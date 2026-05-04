package org.diplom.backend.messages;

import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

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

    List<MessageConversationDto> conversations(String userId) {
        return repo.findBySenderIdOrRecipientIdOrderByCreatedAtDesc(userId, userId).stream()
            .collect(
                java.util.stream.Collectors.toMap(
                    message -> message.senderId.equals(userId) ? message.recipientId : message.senderId,
                    message -> new MessageConversationDto(
                        message.chatId,
                        message.senderId.equals(userId) ? message.recipientId : message.senderId,
                        message.content,
                        message.createdAt.toString()
                    ),
                    (left, right) -> left,
                    java.util.LinkedHashMap::new
                )
            )
            .values()
            .stream()
            .toList();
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
        Deque<Instant> sentAt = sentAtByUserId.computeIfAbsent(userId, key -> new ArrayDeque<>());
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
