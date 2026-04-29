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
    public ResponseEntity<ApiResponse<String>> register(@Valid @RequestBody AuthDtos.LocalRegisterRequest request) {
            AuthUser user = authUserService.registerLocal(request);
            notificationsService.createAndDispatch(
                user.getId().toString(),
                "REGISTRATION",
                "Регистрация завершена",
                "Добро пожаловать в Diploma Music. Ваш аккаунт успешно создан.",
                "/profile"
            );
        return ResponseEntity.status(HttpStatus.CREATED).body(new ApiResponse<>(user.getId().toString()));
    }

    @PostMapping("/local-login")
    @Deprecated(forRemoval = false)
    public ResponseEntity<ApiResponse<AuthDtos.SessionResponse>> localLogin(@Valid @RequestBody AuthDtos.LocalLoginRequest request) {
        SessionPrincipal principal = authUserService.authenticateLocal(request);
        return buildAuthenticatedResponse(principal);
    }

    @PostMapping("/login/local")
    public ResponseEntity<ApiResponse<AuthDtos.SessionResponse>> localLoginCanonical(@Valid @RequestBody AuthDtos.LocalLoginRequest request) {
        SessionPrincipal principal = authUserService.authenticateLocal(request);
        return buildAuthenticatedResponse(principal);
    }

    @GetMapping("/login/{provider}")
    public ResponseEntity<ApiResponse<AuthDtos.OauthLoginLinkResponse>> login(@PathVariable String provider) {
        String providerId = provider.trim().toLowerCase();
        if (!("google".equals(providerId) || "vk".equals(providerId))) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "Unsupported OAuth provider: " + providerId);
        }
        return ResponseEntity.ok(new ApiResponse<>(new AuthDtos.OauthLoginLinkResponse("/oauth2/authorization/" + providerId)));
    }

    @GetMapping("/callback")
    public ResponseEntity<ApiResponse<AuthDtos.SessionResponse>> callback(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof SessionPrincipal principal)) {
            throw new UnauthenticatedSessionException();
        }
        return ResponseEntity.ok(new ApiResponse<>(new AuthDtos.SessionResponse(authUserService.toSessionUserDto(principal))));
    }

    @GetMapping("/session")
    public ResponseEntity<ApiResponse<AuthDtos.SessionResponse>> session(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof SessionPrincipal principal)) {
            throw new UnauthenticatedSessionException();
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
