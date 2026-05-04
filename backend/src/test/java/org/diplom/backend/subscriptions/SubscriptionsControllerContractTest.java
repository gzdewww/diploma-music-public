package org.diplom.backend.subscriptions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.security.AppRole;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

class SubscriptionsControllerContractTest {
    @Test
    void byBuyerUsesCanonicalTargetBuyerId() {
        SubscriptionsService service = Mockito.mock(SubscriptionsService.class);
        SubscriptionsController controller = new SubscriptionsController(service);
        SessionPrincipal admin = new SessionPrincipal(UUID.randomUUID(), "admin@diplom.org", "Admin", AppRole.ADMIN, true);
        when(service.list("buyer-2")).thenReturn(List.of(new SubscriptionResponse(
            "1",
            "buyer-2",
            "producer-1",
            "Producer One",
            "2026-01-01T00:00:00Z"
        )));

        var response = controller.byBuyer(admin, "buyer-2", null);

        verify(service).list("buyer-2");
        assertThat(response.data()).hasSize(1);
    }
}
