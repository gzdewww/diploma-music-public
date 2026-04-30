package org.diplom.backend.notifications;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;
import org.diplom.backend.auth.AuthUser;
import org.diplom.backend.auth.AuthUserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;

class NotificationEventProducerTest {

    @Test
    void sendMailEventDoesNotFailCallerWhenKafkaSendFails() {
        UUID userId = UUID.fromString("11111111-1111-1111-1111-111111111111");
        AuthUser user = new AuthUser();
        user.setId(userId);
        user.setEmail("user@example.com");
        user.setDisplayName("User");

        AuthUserRepository repository = mock(AuthUserRepository.class);
        when(repository.findById(userId)).thenReturn(Optional.of(user));

        @SuppressWarnings("unchecked")
        KafkaTemplate<String, MailNotificationEvent> kafkaTemplate = mock(KafkaTemplate.class);
        when(kafkaTemplate.send(eq("mail.notifications"), eq(userId.toString()), any(MailNotificationEvent.class)))
            .thenThrow(new RuntimeException("Kafka is unavailable"));

        NotificationEventProducer producer = new NotificationEventProducer(kafkaTemplate, repository, "mail.notifications");
        NotificationDto notification = new NotificationDto(
            "notification-1",
            userId.toString(),
            "REGISTRATION",
            "Registration completed",
            "Welcome",
            "/profile",
            false,
            "2026-04-30T13:22:00Z"
        );

        assertDoesNotThrow(() -> producer.sendMailEvent(notification));
    }
}
