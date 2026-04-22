package org.diplom.backend.notifications;

record NotificationDto(
    String id,
    String userId,
    String type,
    String title,
    String description,
    String actionPath,
    Boolean isRead,
    String createdAt
) {
}
