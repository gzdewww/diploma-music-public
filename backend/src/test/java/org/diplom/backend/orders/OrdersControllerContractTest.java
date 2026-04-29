package org.diplom.backend.orders;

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

class OrdersControllerContractTest {
    @Test
    void byBuyerUsesDeprecatedAliasWhenCanonicalMissing() {
        OrdersService service = Mockito.mock(OrdersService.class);
        OrdersController controller = new OrdersController(service);
        SessionPrincipal admin = new SessionPrincipal(UUID.randomUUID(), "admin@diplom.org", "Admin", AppRole.ADMIN, true);
        when(service.byBuyer("legacy-user")).thenReturn(List.of(new OrderDto("1", "legacy-user", BigDecimal.TEN, "2026-01-01T00:00:00Z", "COMPLETED")));

        var response = controller.byBuyer(admin, null, "legacy-user");

        verify(service).byBuyer("legacy-user");
        assertThat(response.data()).hasSize(1);
    }
}
