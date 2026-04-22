package org.diplom.backend.messages;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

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
