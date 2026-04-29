package org.diplom.backend.auth;

import org.diplom.backend.security.AppRole;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

public final class SessionPrincipalHelper {

    private SessionPrincipalHelper() {}

    public static String principalId(SessionPrincipal principal) {
        return principal.getId().toString();
    }

    public static String resolveSelfOrAdminTarget(SessionPrincipal principal, String targetId) {
        if (principal.getRole() == AppRole.ADMIN && targetId != null && !targetId.isBlank()) {
            return targetId;
        }
        return principalId(principal);
    }

    public static String resolveCanonicalTargetBuyerId(String targetBuyerId, String targetUserId) {
        if (targetBuyerId != null && !targetBuyerId.isBlank()) {
            return targetBuyerId;
        }
        return targetUserId;
    }

    public static String requireAdminTarget(String targetId) {
        if (targetId == null || targetId.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "targetUserId is required");
        }
        return targetId;
    }
}
