package org.diplom.backend.orders;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class OrdersService {
    private final OrderRepository repository;
    public OrdersService(OrderRepository repository) { this.repository = repository; }

    public OrderDto checkout(CheckoutRequest request) {
        OrderEntity e = new OrderEntity();
        e.id = UUID.randomUUID().toString(); e.buyerId = request.buyerId(); e.total = request.total(); e.createdAt = OffsetDateTime.now(); e.status = "COMPLETED";
        repository.save(e);
        return new OrderDto(e.id, e.buyerId, e.total, e.createdAt.toString(), e.status);
    }

    public List<OrderDto> byBuyer(String buyerId) {
        return repository.findAll().stream().filter(o -> o.buyerId.equals(buyerId)).map(o -> new OrderDto(o.id,o.buyerId,o.total,o.createdAt.toString(),o.status)).toList();
    }
}
