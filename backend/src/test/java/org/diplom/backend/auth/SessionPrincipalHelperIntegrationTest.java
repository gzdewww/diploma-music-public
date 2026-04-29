package org.diplom.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.UUID;
import org.diplom.backend.security.AppRole;
import org.junit.jupiter.api.Test;

class SessionPrincipalHelperIntegrationTest {

    private SessionPrincipal principal(AppRole role, String id) {
        return new SessionPrincipal(UUID.fromString(id), "user@example.com", "user", role, true);
    }

    @Test
    void selfScenarioIgnoresTargetBuyerId() {
        SessionPrincipal buyer = principal(AppRole.BUYER, "11111111-1111-1111-1111-111111111111");
        String target = SessionPrincipalHelper.resolveCanonicalTargetBuyerId("22222222-2222-2222-2222-222222222222", null);
        assertEquals("11111111-1111-1111-1111-111111111111", SessionPrincipalHelper.resolveSelfOrAdminTarget(buyer, target));
    }

    @Test
    void adminScenarioUsesCanonicalTargetBuyerId() {
        SessionPrincipal admin = principal(AppRole.ADMIN, "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
        String target = SessionPrincipalHelper.resolveCanonicalTargetBuyerId("33333333-3333-3333-3333-333333333333", "legacy");
        assertEquals("33333333-3333-3333-3333-333333333333", SessionPrincipalHelper.resolveSelfOrAdminTarget(admin, target));
    }

    @Test
    void moderatorScenarioFallsBackToSelfEvenForLegacyAlias() {
        SessionPrincipal moderator = principal(AppRole.MODERATOR, "44444444-4444-4444-4444-444444444444");
        String target = SessionPrincipalHelper.resolveCanonicalTargetBuyerId(null, "55555555-5555-5555-5555-555555555555");
        assertEquals("44444444-4444-4444-4444-444444444444", SessionPrincipalHelper.resolveSelfOrAdminTarget(moderator, target));
    }
}
