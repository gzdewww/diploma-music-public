package org.diplom.backend.cart;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
@Table(name = "cart_items")
class CartItemEntity {
    @Id public String id;
    public String buyerId;
    public String trackId;
    public String license;
    public BigDecimal price;
}

interface CartItemRepository extends JpaRepository<CartItemEntity, String> {}

record CartItemDto(String id, String buyerId, String trackId, String license, BigDecimal price) {}
