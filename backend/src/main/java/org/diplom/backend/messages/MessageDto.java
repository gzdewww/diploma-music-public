package org.diplom.backend.messages;

import jakarta.validation.constraints.NotBlank;

record MessageDto(String id, String chatId, String senderId, String recipientId, String content, String createdAt) {
}

record WsSendMessageRequest(@NotBlank String recipientId, @NotBlank String content) {
}

record SendMessageRequest(@NotBlank String recipientId, @NotBlank String content) {
}

record MessageConversationDto(
    String id,
    String participantId,
    String latestMessagePreview,
    String latestMessageAt
) {
}
