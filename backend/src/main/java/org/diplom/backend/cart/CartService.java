package org.diplom.backend.cart;

import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class CartService {
    private final CartItemRepository repository;

    public CartService(CartItemRepository repository) { this.repository = repository; }

    public List<CartItemDto> list(String buyerId) {
        return repository.findAll().stream().filter(i -> i.buyerId.equals(buyerId))
            .map(i -> new CartItemDto(i.id, i.buyerId, i.trackId, i.license, i.price)).toList();
    }

    public CartItemDto add(CartItemDto dto) {
        CartItemEntity e = new CartItemEntity();
        e.id = UUID.randomUUID().toString(); e.buyerId = dto.buyerId(); e.trackId = dto.trackId(); e.license = dto.license(); e.price = dto.price();
        repository.save(e);
        return new CartItemDto(e.id, e.buyerId, e.trackId, e.license, e.price);
    }
}
