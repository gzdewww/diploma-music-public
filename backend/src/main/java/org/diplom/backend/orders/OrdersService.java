package org.diplom.backend.orders;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.notifications.NotificationsService;
import org.springframework.stereotype.Service;

@Service
public class OrdersService {
    private final OrderRepository repository;
    private final NotificationsService notificationsService;

    public OrdersService(OrderRepository repository, NotificationsService notificationsService) {
        this.repository = repository;
        this.notificationsService = notificationsService;
    }

    public OrderDto checkout(CheckoutRequest request) {
        OrderEntity e = new OrderEntity();
        e.id = UUID.randomUUID().toString(); e.buyerId = request.buyerId(); e.total = request.total(); e.createdAt = OffsetDateTime.now(); e.status = "COMPLETED";
        repository.save(e);
        notificationsService.createAndDispatch(
            e.buyerId,
            "PURCHASE",
            "Покупка оформлена",
            "Ваш заказ " + e.id + " успешно оплачен на сумму " + e.total + ".",
            "/orders"
        );
        return new OrderDto(e.id, e.buyerId, e.total, e.createdAt.toString(), e.status);
    }

    public List<OrderDto> byBuyer(String buyerId) {
        return repository.findAll().stream().filter(o -> o.buyerId.equals(buyerId)).map(o -> new OrderDto(o.id,o.buyerId,o.total,o.createdAt.toString(),o.status)).toList();
    }
}
