package org.diplom.backend.messages;

import jakarta.validation.Valid;
import java.util.List;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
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
@RequestMapping("/api/messages")
class MessagesController {
    private final MessagesService service;

    MessagesController(MessagesService service) {
        this.service = service;
    }

    @GetMapping("/history")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<MessageDto>> history(@CurrentSessionPrincipal SessionPrincipal principal, @RequestParam String withUserId) {
        String userId = SessionPrincipalHelper.principalId(principal);
        return new ApiResponse<>(service.history(userId, withUserId));
    }

    @GetMapping("/conversations")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<MessageConversationDto>> conversations(@CurrentSessionPrincipal SessionPrincipal principal) {
        String userId = SessionPrincipalHelper.principalId(principal);
        return new ApiResponse<>(service.conversations(userId));
    }

    @PostMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<MessageDto> create(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @Valid @RequestBody SendMessageRequest request
    ) {
        String userId = SessionPrincipalHelper.principalId(principal);
        return new ApiResponse<>(service.saveMessage(userId, request.recipientId(), request.content()));
    }
}
