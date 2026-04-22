package org.diplom.backend.notifications;

import org.diplom.backend.auth.AuthUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
class NotificationEventProducer {

    private final KafkaTemplate<String, MailNotificationEvent> kafkaTemplate;
    private final AuthUserRepository authUserRepository;
    private final String topic;

    NotificationEventProducer(
        KafkaTemplate<String, MailNotificationEvent> kafkaTemplate,
        AuthUserRepository authUserRepository,
        @Value("${notifications.mail.topic:mail.notifications}") String topic
    ) {
        this.kafkaTemplate = kafkaTemplate;
        this.authUserRepository = authUserRepository;
        this.topic = topic;
    }

    void sendMailEvent(NotificationDto notification) {
        authUserRepository.findById(java.util.UUID.fromString(notification.userId())).ifPresent(user -> {
            MailNotificationEvent event = new MailNotificationEvent(
                user.getEmail(),
                user.getDisplayName(),
                notification.type(),
                notification.title(),
                notification.description(),
                notification.actionPath(),
                notification.createdAt()
            );
            kafkaTemplate.send(topic, notification.userId(), event);
        });
    }
}

record MailNotificationEvent(
    String toEmail,
    String toName,
    String type,
    String title,
    String description,
    String actionPath,
    String createdAt
) {}
