package org.diplom.backend.payouts;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.transactions.LedgerService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class PayoutsService {
    private static final BigDecimal PAYOUT_MIN_AMOUNT = BigDecimal.valueOf(1000);

    private final PayoutRepository repo;
    private final ProducerBalanceService balanceService;
    private final LedgerService ledgerService;

    PayoutsService(PayoutRepository repo, ProducerBalanceService balanceService, LedgerService ledgerService) {
        this.repo = repo;
        this.balanceService = balanceService;
        this.ledgerService = ledgerService;
    }

    List<PayoutDto> list(String producerId) {
        return repo.findByProducerIdOrderByCreatedAtDesc(producerId).stream().map(this::toDto).toList();
    }

    PayoutDto request(PayoutCreateRequest dto) {
        if (dto.amount().compareTo(PAYOUT_MIN_AMOUNT) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Minimum payout amount is 1000 tokens");
        }

        var snapshot = balanceService.getOrCreateSnapshot(dto.producerId());
        if (snapshot.availablePayout.compareTo(dto.amount()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient available payout balance");
        }

        PayoutRequestEntity entity = new PayoutRequestEntity();
        entity.id = UUID.randomUUID().toString();
        entity.producerId = dto.producerId();
        entity.amount = dto.amount();
        entity.status = "PENDING";
        entity.note = dto.note();
        entity.createdAt = OffsetDateTime.now();
        repo.save(entity);

        balanceService.reservePendingPayout(dto.producerId(), dto.amount());
        ledgerService.payoutRequestDebit(dto.producerId(), dto.amount(), entity.id, "Payout request");
        return toDto(entity);
    }

    PayoutDto updateStatus(String payoutId, PayoutStatusUpdateRequest request) {
        PayoutRequestEntity entity = repo.findById(payoutId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payout request not found"));
        String newStatus = request.status().trim().toUpperCase();
        if (!List.of("PENDING", "APPROVED", "REJECTED", "PAID").contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported payout status");
        }

        entity.status = newStatus;
        entity.note = request.note() == null ? entity.note : request.note();
        repo.save(entity);

        if ("REJECTED".equals(newStatus)) {
            balanceService.releasePendingPayout(entity.producerId, entity.amount);
        }

        if ("PAID".equals(newStatus)) {
            balanceService.completePaidPayout(entity.producerId, entity.amount);
        }

        return toDto(entity);
    }

    ProducerBalanceSnapshotDto snapshot(String producerId) {
        return balanceService.toDto(balanceService.getOrCreateSnapshot(producerId));
    }

    private PayoutDto toDto(PayoutRequestEntity payoutRequest) {
        return new PayoutDto(
            payoutRequest.id,
            payoutRequest.producerId,
            payoutRequest.amount,
            payoutRequest.status,
            payoutRequest.note,
            payoutRequest.createdAt.toString()
        );
    }
}
