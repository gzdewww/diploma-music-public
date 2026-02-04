package org.diplom.mailsender.configuration.service;

import lombok.RequiredArgsConstructor;
import org.diplom.mailsender.vo.NotificationVo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class KafkaListener {

    @org.springframework.kafka.annotation.KafkaListener(topics = "${kafka.consumer.topic}")
    public void listen(NotificationVo notificationVo) {
        System.out.println(notificationVo);
    }
}
