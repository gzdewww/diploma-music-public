package org.diplom.backend.transactions;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Entity
@Table(name = "ledger_transactions")
class LedgerTransactionEntity {
    @Id public String id;
    public String userId;
    public String type;
    public String direction;
    public BigDecimal amount;
    public String status;
    public String note;
    public String relatedOrderId;
    public OffsetDateTime createdAt;
}

interface LedgerTransactionRepository extends JpaRepository<LedgerTransactionEntity, String> {
    List<LedgerTransactionEntity> findByUserIdOrderByCreatedAtDesc(String userId);
}

record LedgerTransactionDto(
    String id,
    String userId,
    String type,
    String direction,
    BigDecimal amount,
    String status,
    String note,
    String relatedOrderId,
    String createdAt
) {}

record LedgerOperationRequest(String userId, BigDecimal amount, String note, String relatedOrderId) {}

@RestController
@RequestMapping("/api/ledger")
class TransactionsController {
    private final LedgerService service;

    TransactionsController(LedgerService service) {
        this.service = service;
    }

    @GetMapping("/transactions")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<List<LedgerTransactionDto>> history(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId
    ) {
        return new ApiResponse<>(service.history(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId)));
    }

    @PostMapping("/top-up")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<LedgerTransactionDto> topUp(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @RequestBody LedgerOperationRequest request
    ) {
        String userId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId);
        return new ApiResponse<>(service.topUp(userId, request.amount(), request.note()));
    }

    @PostMapping("/admin-credit")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<LedgerTransactionDto> adminCredit(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam String targetUserId,
        @RequestBody LedgerOperationRequest request
    ) {
        String userId = SessionPrincipalHelper.requireAdminTarget(targetUserId);
        return new ApiResponse<>(service.adminCredit(userId, request.amount(), request.note()));
    }
}
