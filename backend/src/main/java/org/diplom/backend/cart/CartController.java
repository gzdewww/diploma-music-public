package org.diplom.backend.cart;

import java.util.List;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
@AllowedRoles({AppRole.BUYER, AppRole.ADMIN})
public class CartController {
    private final CartService service;
    public CartController(CartService service) { this.service = service; }

    @GetMapping
    public ApiResponse<List<CartItemDto>> list(@RequestParam String buyerId) { return new ApiResponse<>(service.list(buyerId)); }

    @PostMapping("/items")
    public ApiResponse<CartItemDto> add(@RequestBody CartItemDto dto) { return new ApiResponse<>(service.add(dto)); }
}
