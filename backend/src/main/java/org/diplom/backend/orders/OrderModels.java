package org.diplom.backend.orders;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
@Table(name = "purchase_orders")
class PurchaseOrderEntity {
    @Id public String id;
    public String buyerId;
    public BigDecimal total;
    public OffsetDateTime createdAt;
    public String status;
}

interface PurchaseOrderRepository extends JpaRepository<PurchaseOrderEntity, String> {
    List<PurchaseOrderEntity> findByBuyerIdOrderByCreatedAtDesc(String buyerId);
}

record CheckoutProducerCredit(String producerId, BigDecimal amount, String note) {}
record CheckoutRequest(String buyerId, BigDecimal total, List<CheckoutProducerCredit> producerCredits) {}
record PurchaseOrderDto(String id, String buyerId, BigDecimal total, String createdAt, String status) {}
