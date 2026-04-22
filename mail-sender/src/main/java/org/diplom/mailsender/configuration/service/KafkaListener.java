package org.diplom.mailsender.configuration.service;

import lombok.RequiredArgsConstructor;
import org.diplom.mailsender.vo.NotificationVo;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class KafkaListener {

    private final MailDispatchService mailDispatchService;

    @org.springframework.kafka.annotation.KafkaListener(topics = "${kafka.consumer.topic}")
    public void listen(NotificationVo notificationVo) {
        mailDispatchService.send(notificationVo);
    }
}
