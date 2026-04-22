package org.diplom.backend.orders;

import java.util.List;
import java.util.UUID;
import org.diplom.backend.payouts.ProducerBalanceService;
import org.diplom.backend.transactions.LedgerService;
import org.springframework.stereotype.Service;

@Service
public class OrdersService {
    private final PurchaseOrderRepository repository;
    private final LedgerService ledgerService;
    private final ProducerBalanceService balanceService;

    public OrdersService(
        PurchaseOrderRepository repository,
        LedgerService ledgerService,
        ProducerBalanceService balanceService
    ) {
        this.repository = repository;
        this.ledgerService = ledgerService;
        this.balanceService = balanceService;
    }

    public PurchaseOrderDto checkout(CheckoutRequest request) {
        PurchaseOrderEntity e = new PurchaseOrderEntity();
        e.id = UUID.randomUUID().toString();
        e.buyerId = request.buyerId();
        e.total = request.total();
        e.createdAt = java.time.OffsetDateTime.now();
        e.status = "COMPLETED";
        repository.save(e);

        ledgerService.checkoutDebit(request.buyerId(), request.total(), e.id, "Checkout purchase debit");

        if (request.producerCredits() != null) {
            request.producerCredits().forEach((credit) -> {
                ledgerService.checkoutCredit(
                    credit.producerId(),
                    credit.amount(),
                    e.id,
                    credit.note() == null ? "Checkout producer credit" : credit.note()
                );
                balanceService.creditRevenue(credit.producerId(), credit.amount());
            });
        }

        return new PurchaseOrderDto(e.id, e.buyerId, e.total, e.createdAt.toString(), e.status);
    }

    public List<PurchaseOrderDto> byBuyer(String buyerId) {
        return repository.findByBuyerIdOrderByCreatedAtDesc(buyerId)
            .stream()
            .map(o -> new PurchaseOrderDto(o.id, o.buyerId, o.total, o.createdAt.toString(), o.status))
            .toList();
    }
}
