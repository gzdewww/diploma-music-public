package org.diplom.mailsender.configuration.service;

import org.diplom.mailsender.vo.NotificationVo;
import org.springframework.stereotype.Service;

@Service
public class MailTemplateService {

    public MailTemplate resolve(NotificationVo event) {
        String name = event.getToName() == null || event.getToName().isBlank() ? "пользователь" : event.getToName();
        String action = event.getActionPath() == null ? "" : "\n\nОткрыть: " + event.getActionPath();

        return switch (normalizeType(event.getType())) {
            case "REGISTRATION" -> new MailTemplate(
                "Добро пожаловать в Diploma Music",
                "Здравствуйте, " + name + "!\n\nВаш аккаунт успешно зарегистрирован." + action
            );
            case "PURCHASE" -> new MailTemplate(
                "Покупка успешно завершена",
                "Здравствуйте, " + name + "!\n\n" + event.getDescription() + action
            );
            case "COMMENT" -> new MailTemplate(
                "Новое событие в комментариях",
                "Здравствуйте, " + name + "!\n\n" + event.getDescription() + action
            );
            case "PAYOUT" -> new MailTemplate(
                "Статус заявки на выплату",
                "Здравствуйте, " + name + "!\n\n" + event.getDescription() + action
            );
            default -> new MailTemplate(
                event.getTitle() == null || event.getTitle().isBlank() ? "Уведомление Diploma Music" : event.getTitle(),
                "Здравствуйте, " + name + "!\n\n" + event.getDescription() + action
            );
        };
    }

    private String normalizeType(String type) {
        return type == null ? "" : type.trim().toUpperCase();
    }

    public record MailTemplate(String subject, String body) {}
}
