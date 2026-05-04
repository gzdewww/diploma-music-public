package org.diplom.backend.messages;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface MessageRepository extends JpaRepository<MessageEntity, String> {
    List<MessageEntity> findByChatIdOrderByCreatedAtAsc(String chatId);
    List<MessageEntity> findBySenderIdOrRecipientIdOrderByCreatedAtDesc(String senderId, String recipientId);
}
