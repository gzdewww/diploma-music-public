package org.diplom.backend.subscriptions;

import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.*;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="subscriptions") class SubscriptionEntity { @Id public String id; public String buyerId; public String producerId; public OffsetDateTime createdAt; }
interface SubscriptionRepository extends JpaRepository<SubscriptionEntity,String>{}
record SubscriptionResponse(String id,String buyerId,String producerId,String createdAt){}
record SubscriptionCreateRequest(String buyerId,String producerId){}

@Service class SubscriptionsService { private final SubscriptionRepository repo; SubscriptionsService(SubscriptionRepository repo){this.repo=repo;}
 List<SubscriptionResponse> list(String buyerId){return repo.findAll().stream().filter(s->s.buyerId.equals(buyerId)).map(s->new SubscriptionResponse(s.id,s.buyerId,s.producerId,s.createdAt.toString())).toList();}
 SubscriptionResponse create(SubscriptionCreateRequest request){SubscriptionEntity e=new SubscriptionEntity(); e.id=UUID.randomUUID().toString(); e.buyerId=request.buyerId(); e.producerId=request.producerId(); e.createdAt=OffsetDateTime.now(); repo.save(e); return new SubscriptionResponse(e.id,e.buyerId,e.producerId,e.createdAt.toString());}}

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
    ApiResponse<SubscriptionResponse> create(@RequestBody SubscriptionCreateRequest request) {
        return new ApiResponse<>(service.create(request));
    }
}
