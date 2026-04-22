package org.diplom.mailsender.configuration.service;

import org.diplom.mailsender.vo.NotificationVo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class MailDispatchService {

    private final JavaMailSender mailSender;
    private final MailTemplateService templateService;
    private final String fromEmail;

    public MailDispatchService(
        JavaMailSender mailSender,
        MailTemplateService templateService,
        @Value("${mail.sender.from}") String fromEmail
    ) {
        this.mailSender = mailSender;
        this.templateService = templateService;
        this.fromEmail = fromEmail;
    }

    public void send(NotificationVo event) {
        if (event.getToEmail() == null || event.getToEmail().isBlank()) {
            return;
        }

        MailTemplateService.MailTemplate template = templateService.resolve(event);
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(event.getToEmail());
        message.setSubject(template.subject());
        message.setText(template.body());
        mailSender.send(message);
    }
}
