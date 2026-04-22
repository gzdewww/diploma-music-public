package org.diplom.mailsender.vo;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Getter
@ToString
@NoArgsConstructor
public class NotificationVo {
    private String toEmail;
    private String toName;
    private String type;
    private String title;
    private String description;
    private String actionPath;
    private String createdAt;
}
