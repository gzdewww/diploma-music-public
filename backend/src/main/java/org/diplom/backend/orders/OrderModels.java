package org.diplom.backend.orders;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
@Table(name = "orders")
class OrderEntity {
    @Id public String id;
    public String buyerId;
    public BigDecimal total;
    public OffsetDateTime createdAt;
    public String status;
}

interface PurchaseOrderRepository extends JpaRepository<PurchaseOrderEntity, String> {
    List<PurchaseOrderEntity> findByBuyerIdOrderByCreatedAtDesc(String buyerId);
}

record CheckoutItemRequest(
    String trackId,
    String trackTitle,
    String producerDisplayName,
    String licenseType,
    BigDecimal price,
    List<String> rights
) {}

record CheckoutRequest(String buyerId, String buyerDisplayName, BigDecimal total, List<CheckoutItemRequest> items) {}
record OrderDto(String id, String buyerId, BigDecimal total, String createdAt, String status) {}
