package org.diplom.backend.payouts;

import jakarta.validation.Valid;
import java.util.List;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
    ApiResponse<PayoutDto> request(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @Valid @RequestBody PayoutCreateRequest dto
    ) {
        return new ApiResponse<>(service.request(new PayoutCreateRequest(
            SessionPrincipalHelper.principalId(principal),
            dto.amount(),
            dto.note()
        )));
    }

    @PatchMapping("/{payoutId}")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<PayoutDto> updateStatus(@PathVariable String payoutId, @Valid @RequestBody PayoutStatusUpdateRequest request) {
        return new ApiResponse<>(service.updateStatus(payoutId, request));
    }
}
