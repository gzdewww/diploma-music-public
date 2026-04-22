package org.diplom.backend.comments;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "comments")
class CommentEntity {
    @Id
    public String id;
    public String trackId;
    public String parentId;
    public String authorId;
    public String authorRole;
    public String content;
    public OffsetDateTime createdAt;
}
