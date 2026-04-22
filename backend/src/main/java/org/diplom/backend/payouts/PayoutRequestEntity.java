package org.diplom.backend.payouts;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "payout_requests")
class PayoutRequestEntity {
    @Id
    public String id;
    public String producerId;
    public BigDecimal amount;
    public String status;
    public String note;
    public OffsetDateTime createdAt;
}
