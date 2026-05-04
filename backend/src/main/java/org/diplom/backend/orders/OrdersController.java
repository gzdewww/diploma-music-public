package org.diplom.backend.orders;

import java.util.List;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrdersController {
    private final OrdersService service;

    public OrdersController(OrdersService service) {
        this.service = service;
    }

    @PostMapping("/checkout")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    public ApiResponse<OrderDto> checkout(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestBody CheckoutRequest request
    ) {
        CheckoutRequest trustedRequest = new CheckoutRequest(
            SessionPrincipalHelper.principalId(principal),
            principal.getDisplayName(),
            request.total(),
            request.items()
        );
        return new ApiResponse<>(service.checkout(trustedRequest));
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.ADMIN, AppRole.MODERATOR})
    public ApiResponse<List<OrderDto>> byBuyer(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @io.swagger.v3.oas.annotations.Parameter(description = "Canonical buyer selector. Use targetBuyerId.")
        @RequestParam(required = false) String targetBuyerId,
        @io.swagger.v3.oas.annotations.Parameter(description = "Deprecated alias for backward compatibility. Will be removed.", deprecated = true)
        @RequestParam(required = false) String targetUserId
    ) {
        return new ApiResponse<>(service.byBuyer(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, SessionPrincipalHelper.resolveCanonicalTargetBuyerId(targetBuyerId, targetUserId))));
    }
}
