package org.diplom.backend.notifications;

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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
class NotificationsController {

    private final NotificationsService service;

    NotificationsController(NotificationsService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<NotificationDto>> list(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId
    ) {
        return new ApiResponse<>(service.list(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId)));
    }

    @PatchMapping("/{notificationId}/read")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<Boolean> markRead(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId,
        @PathVariable String notificationId
    ) {
        service.markRead(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId), notificationId);
        return new ApiResponse<>(Boolean.TRUE);
    }

    @PatchMapping("/read-all")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<Boolean> markAllRead(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetUserId
    ) {
        service.markAllRead(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetUserId));
        return new ApiResponse<>(Boolean.TRUE);
    }
}
