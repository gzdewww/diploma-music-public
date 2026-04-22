package org.diplom.backend.orders;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
@Table(name = "orders")
class OrderEntity { @Id public String id; public String buyerId; public BigDecimal total; public OffsetDateTime createdAt; public String status; }

interface OrderRepository extends JpaRepository<OrderEntity, String> {}

record CheckoutRequest(String buyerId, BigDecimal total) {}
record OrderDto(String id, String buyerId, BigDecimal total, String createdAt, String status) {}
