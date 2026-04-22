package org.diplom.backend.orders;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrdersService {
    private final OrderRepository repository;
    private final JdbcTemplate jdbcTemplate;

    public OrdersService(OrderRepository repository, JdbcTemplate jdbcTemplate) {
        this.repository = repository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public OrderDto checkout(CheckoutRequest request) {
        OrderEntity e = new OrderEntity();
        e.id = UUID.randomUUID().toString();
        e.buyerId = request.buyerId();
        e.total = request.total();
        e.createdAt = OffsetDateTime.now();
        e.status = "COMPLETED";
        repository.save(e);

        List<CheckoutItemRequest> items = request.items() == null ? List.of() : request.items();
        for (CheckoutItemRequest item : items) {
            jdbcTemplate.update(
                """
                insert into licenses (
                    id, order_id, buyer_id, track_id, license_type, price, issued_at,
                    buyer_display_name, producer_display_name, track_title, rights_text
                ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                UUID.randomUUID().toString(),
                e.id,
                request.buyerId(),
                item.trackId(),
                item.licenseType(),
                item.price(),
                e.createdAt,
                request.buyerDisplayName(),
                item.producerDisplayName(),
                item.trackTitle(),
                String.join("\n", item.rights() == null ? List.of() : item.rights())
            );
        }

        return new OrderDto(e.id, e.buyerId, e.total, e.createdAt.toString(), e.status);
    }

    public List<OrderDto> byBuyer(String buyerId) {
        return repository.findAll().stream()
            .filter(o -> o.buyerId.equals(buyerId))
            .map(o -> new OrderDto(o.id, o.buyerId, o.total, o.createdAt.toString(), o.status))
            .toList();
    }
}
