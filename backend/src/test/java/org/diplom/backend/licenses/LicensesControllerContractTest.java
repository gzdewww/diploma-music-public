package org.diplom.backend.licenses;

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

class LicensesControllerContractTest {
    @Test
    void listFallsBackToPrincipalWhenAdminTargetAbsent() {
        LicensesService service = Mockito.mock(LicensesService.class);
        LicensesController controller = new LicensesController(service);
        SessionPrincipal buyer = new SessionPrincipal(UUID.randomUUID(), "buyer@diplom.org", "Buyer", AppRole.BUYER, true);
        String buyerId = buyer.getId().toString();
        when(service.list(buyerId)).thenReturn(List.of(new LicenseResponse("1", "ord-1", buyerId, "track-1", "STANDARD", BigDecimal.TEN, "2026-01-01T00:00:00Z", "Buyer", "Producer", "Track", "rights")));

        var response = controller.list(buyer, null, null);

        verify(service).list(buyerId);
        assertThat(response.data()).hasSize(1);
    }
}
