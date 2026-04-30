package org.diplom.backend.notifications;

import org.diplom.backend.auth.AuthUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
class NotificationEventProducer {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventProducer.class);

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
            try {
                kafkaTemplate.send(topic, notification.userId(), event)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.warn("Unable to publish mail notification {} to Kafka topic {}", notification.id(), topic, ex);
                        }
                    });
            } catch (RuntimeException ex) {
                log.warn("Unable to publish mail notification {} to Kafka topic {}", notification.id(), topic, ex);
            }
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
