package org.diplom.backend.notifications;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "notifications")
class NotificationEntity {
    @Id
    public String id;
    @Column(name = "user_id")
    public String userId;
    public String type;
    public String title;
    public String description;
    @Column(name = "action_path")
    public String actionPath;
    @Column(name = "is_read")
    public Boolean isRead;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}
