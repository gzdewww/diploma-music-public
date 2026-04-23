package org.diplom.backend.reports;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import java.time.OffsetDateTime;

@Entity
@Table(name = "reports")
class ReportEntity {
    @Id
    public String id;
    @Column(name = "reporter_id")
    public String reporterId;
    @Column(name = "target_type")
    public String targetType;
    @Column(name = "target_id")
    public String targetId;
    public String reason;
    public String status;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}
