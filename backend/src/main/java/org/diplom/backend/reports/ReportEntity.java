package org.diplom.backend.reports;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "reports")
class ReportEntity {
    @Id
    public String id;
    public String reporterId;
    public String targetType;
    public String targetId;
    public String reason;
    public String status;
    public OffsetDateTime createdAt;
}
