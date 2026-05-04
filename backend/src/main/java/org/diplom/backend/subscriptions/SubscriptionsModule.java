package org.diplom.backend.subscriptions;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@Entity @Table(name="subscriptions") class SubscriptionEntity { @Id public String id; public String buyerId; public String producerId; public OffsetDateTime createdAt; }
interface SubscriptionRepository extends JpaRepository<SubscriptionEntity,String>{
    List<SubscriptionEntity> findByBuyerIdOrderByCreatedAtDesc(String buyerId);
    Optional<SubscriptionEntity> findByBuyerIdAndProducerId(String buyerId, String producerId);
}
record SubscriptionResponse(String id,String buyerId,String producerId,String producerDisplayName,String createdAt){}
record SubscriptionCreateRequest(String producerId){}

@Service
class SubscriptionsService {
    private final SubscriptionRepository repo;
    private final JdbcTemplate jdbcTemplate;

    SubscriptionsService(SubscriptionRepository repo, JdbcTemplate jdbcTemplate) {
        this.repo = repo;
        this.jdbcTemplate = jdbcTemplate;
    }

    List<SubscriptionResponse> list(String buyerId) {
        return repo.findByBuyerIdOrderByCreatedAtDesc(buyerId).stream().map(this::toDto).toList();
    }

    @Transactional
    SubscriptionResponse create(String buyerId, SubscriptionCreateRequest request) {
        String producerId = cleanProducerId(request.producerId());
        if (buyerId.equals(producerId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot subscribe to your own profile");
        }
        ensureProducerExists(producerId);

        SubscriptionEntity entity = repo.findByBuyerIdAndProducerId(buyerId, producerId).orElseGet(() -> {
            SubscriptionEntity created = new SubscriptionEntity();
            created.id = UUID.randomUUID().toString();
            created.buyerId = buyerId;
            created.producerId = producerId;
            created.createdAt = OffsetDateTime.now();
            return created;
        });

        repo.save(entity);
        return toDto(entity);
    }

    @Transactional
    void delete(String buyerId, String producerId) {
        String cleanedProducerId = cleanProducerId(producerId);
        repo.findByBuyerIdAndProducerId(buyerId, cleanedProducerId).ifPresent(repo::delete);
    }

    private SubscriptionResponse toDto(SubscriptionEntity entity) {
        return new SubscriptionResponse(
            entity.id,
            entity.buyerId,
            entity.producerId,
            resolveProducerDisplayName(entity.producerId),
            entity.createdAt.toString()
        );
    }

    private String resolveProducerDisplayName(String producerId) {
        List<String> names = jdbcTemplate.query(
            "select display_name from auth_users where cast(id as varchar) = ?",
            (rs, rowNum) -> rs.getString("display_name"),
            producerId
        );
        return names.isEmpty() ? producerId : names.get(0);
    }

    private void ensureProducerExists(String producerId) {
        Long count = jdbcTemplate.queryForObject(
            "select count(*) from auth_users where cast(id as varchar) = ? and role = 'PRODUCER'",
            Long.class,
            producerId
        );
        if (count == null || count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Producer profile not found");
        }
    }

    private String cleanProducerId(String producerId) {
        if (producerId == null || producerId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Producer id is required");
        }
        return producerId.trim();
    }
}

@RestController
@RequestMapping("/api/subscriptions")
class SubscriptionsController {
    private final SubscriptionsService service;

    SubscriptionsController(SubscriptionsService service) { this.service = service; }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.ADMIN})
    ApiResponse<List<SubscriptionResponse>> byBuyer(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @io.swagger.v3.oas.annotations.Parameter(description = "Canonical buyer selector. Use targetBuyerId.")
        @RequestParam(required = false) String targetBuyerId,
        @io.swagger.v3.oas.annotations.Parameter(description = "Deprecated alias for backward compatibility. Will be removed.", deprecated = true)
        @RequestParam(required = false) String targetUserId
    ) {
        String resolvedBuyerId = SessionPrincipalHelper.resolveSelfOrAdminTarget(
            principal,
            SessionPrincipalHelper.resolveCanonicalTargetBuyerId(targetBuyerId, targetUserId)
        );
        return new ApiResponse<>(service.list(resolvedBuyerId));
    }

    @PostMapping
    @AllowedRoles({AppRole.BUYER})
    ApiResponse<SubscriptionResponse> create(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestBody SubscriptionCreateRequest request
    ) {
        return new ApiResponse<>(service.create(SessionPrincipalHelper.principalId(principal), request));
    }

    @DeleteMapping("/{producerId}")
    @AllowedRoles({AppRole.BUYER})
    ApiResponse<Boolean> delete(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @PathVariable String producerId
    ) {
        service.delete(SessionPrincipalHelper.principalId(principal), producerId);
        return new ApiResponse<>(Boolean.TRUE);
    }
}
