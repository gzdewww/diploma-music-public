package org.diplom.backend.auth;

import jakarta.validation.Valid;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.notifications.NotificationsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthUserService authUserService;
    private final SessionTokenService sessionTokenService;
    private final NotificationsService notificationsService;

    public AuthController(AuthUserService authUserService, SessionTokenService sessionTokenService, NotificationsService notificationsService) {
        this.authUserService = authUserService;
        this.sessionTokenService = sessionTokenService;
        this.notificationsService = notificationsService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody AuthDtos.LocalRegisterRequest request) {
        try {
            AuthUser user = authUserService.registerLocal(request);
            notificationsService.createAndDispatch(
                user.getId().toString(),
                "REGISTRATION",
                "Регистрация завершена",
                "Добро пожаловать в Diploma Music. Ваш аккаунт успешно создан.",
                "/profile"
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(new ApiResponse<>(user.getId().toString()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PostMapping("/local-login")
    public ResponseEntity<?> localLogin(@Valid @RequestBody AuthDtos.LocalLoginRequest request) {
        try {
            SessionPrincipal principal = authUserService.authenticateLocal(request);
            return buildAuthenticatedResponse(principal);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ex.getMessage());
        }
    }

    @GetMapping("/login/{provider}")
    public ResponseEntity<ApiResponse<AuthDtos.OauthLoginLinkResponse>> login(@PathVariable String provider) {
        String providerId = provider.trim().toLowerCase();
        if (!("google".equals(providerId) || "vk".equals(providerId))) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(new ApiResponse<>(new AuthDtos.OauthLoginLinkResponse("/oauth2/authorization/" + providerId)));
    }

    @GetMapping("/callback")
    public ResponseEntity<?> callback(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof SessionPrincipal principal)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(new ApiResponse<>(new AuthDtos.SessionResponse(authUserService.toSessionUserDto(principal))));
    }

    @GetMapping("/session")
    public ResponseEntity<?> session(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof SessionPrincipal principal)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(new ApiResponse<>(new AuthDtos.SessionResponse(authUserService.toSessionUserDto(principal))));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        SecurityContextHolder.clearContext();
        ResponseEntity.HeadersBuilder<?> response = ResponseEntity.noContent();
        return response.header("Set-Cookie", AuthTokenFilter.AUTH_COOKIE_NAME + "=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax").build();
    }

    private ResponseEntity<ApiResponse<AuthDtos.SessionResponse>> buildAuthenticatedResponse(SessionPrincipal principal) {
        String token = sessionTokenService.issueToken(principal);

        return ResponseEntity.ok()
            .header("Set-Cookie", AuthTokenFilter.AUTH_COOKIE_NAME + "=" + token
                + "; Max-Age=" + sessionTokenService.getTtlSeconds()
                + "; Path=/; HttpOnly; SameSite=Lax")
            .body(new ApiResponse<>(new AuthDtos.SessionResponse(authUserService.toSessionUserDto(principal))));
    }
}
