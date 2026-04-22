package org.diplom.backend.transactions;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class LedgerService {
    private final LedgerTransactionRepository repo;

    public LedgerService(LedgerTransactionRepository repo) {
        this.repo = repo;
    }

    public List<LedgerTransactionDto> history(String userId) {
        return repo.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toDto).toList();
    }

    public LedgerTransactionDto topUp(String userId, BigDecimal amount, String note) {
        return record(userId, "TOP_UP", "CREDIT", amount, "COMPLETED", note, null);
    }

    public LedgerTransactionDto adminCredit(String userId, BigDecimal amount, String note) {
        return record(userId, "ADMIN_CREDIT", "CREDIT", amount, "COMPLETED", note, null);
    }

    public LedgerTransactionDto checkoutDebit(String userId, BigDecimal amount, String orderId, String note) {
        return record(userId, "CHECKOUT_DEBIT", "DEBIT", amount, "COMPLETED", note, orderId);
    }

    public LedgerTransactionDto checkoutCredit(String producerId, BigDecimal amount, String orderId, String note) {
        return record(producerId, "CHECKOUT_CREDIT", "CREDIT", amount, "COMPLETED", note, orderId);
    }

    public LedgerTransactionDto payoutRequestDebit(String producerId, BigDecimal amount, String requestId, String note) {
        return record(producerId, "PAYOUT_REQUEST", "DEBIT", amount, "PENDING", note, requestId);
    }

    private LedgerTransactionDto record(
        String userId,
        String type,
        String direction,
        BigDecimal amount,
        String status,
        String note,
        String relatedOrderId
    ) {
        LedgerTransactionEntity e = new LedgerTransactionEntity();
        e.id = UUID.randomUUID().toString();
        e.userId = userId;
        e.type = type;
        e.direction = direction;
        e.amount = amount;
        e.status = status;
        e.note = note;
        e.relatedOrderId = relatedOrderId;
        e.createdAt = OffsetDateTime.now();
        repo.save(e);
        return toDto(e);
    }

    private LedgerTransactionDto toDto(LedgerTransactionEntity e) {
        return new LedgerTransactionDto(
            e.id,
            e.userId,
            e.type,
            e.direction,
            e.amount,
            e.status,
            e.note,
            e.relatedOrderId,
            e.createdAt.toString()
        );
    }
}
