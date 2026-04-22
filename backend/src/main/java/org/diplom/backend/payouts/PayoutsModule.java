package org.diplom.backend.payouts;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.diplom.backend.transactions.LedgerService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@Entity
@Table(name = "payout_requests")
class PayoutRequestEntity {
    @Id public String id;
    public String producerId;
    public BigDecimal amount;
    public String status;
    public String note;
    public OffsetDateTime createdAt;
}

interface PayoutRepository extends JpaRepository<PayoutRequestEntity, String> {
    List<PayoutRequestEntity> findByProducerIdOrderByCreatedAtDesc(String producerId);
}

record PayoutDto(String id, String producerId, BigDecimal amount, String status, String note, String createdAt) {}
record PayoutCreateRequest(String producerId, BigDecimal amount, String note) {}
record PayoutStatusUpdateRequest(String status, String note) {}
record ProducerBalanceSnapshotDto(
    String producerId,
    BigDecimal creditedRevenue,
    BigDecimal pendingPayout,
    BigDecimal availablePayout,
    String updatedAt
) {}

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
        if (dto.amount() == null || dto.amount().compareTo(PAYOUT_MIN_AMOUNT) < 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Minimum payout amount is 1000 tokens"
            );
        }

        var snapshot = balanceService.getOrCreateSnapshot(dto.producerId());
        if (snapshot.availablePayout.compareTo(dto.amount()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient available payout balance");
        }

        PayoutRequestEntity e = new PayoutRequestEntity();
        e.id = UUID.randomUUID().toString();
        e.producerId = dto.producerId();
        e.amount = dto.amount();
        e.status = "PENDING";
        e.note = dto.note();
        e.createdAt = OffsetDateTime.now();
        repo.save(e);

        balanceService.reservePendingPayout(dto.producerId(), dto.amount());
        ledgerService.payoutRequestDebit(dto.producerId(), dto.amount(), e.id, "Payout request");
        return toDto(e);
    }

    PayoutDto updateStatus(String payoutId, PayoutStatusUpdateRequest request) {
        PayoutRequestEntity entity = repo.findById(payoutId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payout request not found"));
        String newStatus = request.status() == null ? entity.status : request.status().trim().toUpperCase();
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

    private PayoutDto toDto(PayoutRequestEntity p) {
        return new PayoutDto(p.id, p.producerId, p.amount, p.status, p.note, p.createdAt.toString());
    }
}

@RestController
@RequestMapping("/api/payouts")
class PayoutsController {
    private final PayoutsService service;

    PayoutsController(PayoutsService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<List<PayoutDto>> list(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetProducerId
    ) {
        return new ApiResponse<>(service.list(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetProducerId)));
    }

    @GetMapping("/snapshot")
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<ProducerBalanceSnapshotDto> snapshot(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetProducerId
    ) {
        return new ApiResponse<>(service.snapshot(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetProducerId)));
    }

    @PostMapping
    @AllowedRoles({AppRole.PRODUCER})
    ApiResponse<PayoutDto> request(@RequestBody PayoutCreateRequest dto) {
        return new ApiResponse<>(service.request(dto));
    }

    @PatchMapping("/{payoutId}")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<PayoutDto> updateStatus(@PathVariable String payoutId, @RequestBody PayoutStatusUpdateRequest request) {
        return new ApiResponse<>(service.updateStatus(payoutId, request));
    }
}
