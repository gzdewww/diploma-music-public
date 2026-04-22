package org.diplom.backend.orders;

import java.util.List;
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
    @AllowedRoles({AppRole.BUYER, AppRole.ADMIN})
    public ApiResponse<PurchaseOrderDto> checkout(@RequestBody CheckoutRequest request) {
        return new ApiResponse<>(service.checkout(request));
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.ADMIN, AppRole.MODERATOR})
    public ApiResponse<List<PurchaseOrderDto>> byBuyer(@RequestParam String buyerId) {
        return new ApiResponse<>(service.byBuyer(buyerId));
    }
}
