package org.diplom.backend.cart;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.security.AppRole;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

class CartControllerContractTest {
    @Test
    void listUsesCanonicalTargetBuyerIdForAdmin() {
        CartService service = Mockito.mock(CartService.class);
        CartController controller = new CartController(service);
        SessionPrincipal admin = new SessionPrincipal(UUID.randomUUID(), "admin@diplom.org", "Admin", AppRole.ADMIN, true);
        when(service.list("buyer-1")).thenReturn(List.of(new CartItemDto("1", "buyer-1", "track-1", "STANDARD", BigDecimal.ONE)));

        var response = controller.list(admin, "buyer-1", null);

        verify(service).list("buyer-1");
        assertThat(response.data()).hasSize(1);
    }
}
