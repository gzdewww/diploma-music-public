package org.diplom.backend.auth;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class OAuthLoginSuccessHandler implements AuthenticationSuccessHandler {

    private final AuthUserService authUserService;
    private final OAuthProfileMapper profileMapper;
    private final SessionTokenService sessionTokenService;
    private final String frontendCallbackUrl;

    public OAuthLoginSuccessHandler(
        AuthUserService authUserService,
        OAuthProfileMapper profileMapper,
        SessionTokenService sessionTokenService,
        @Value("${security.auth.frontend-callback-url:http://localhost:5173/login}") String frontendCallbackUrl
    ) {
        this.authUserService = authUserService;
        this.profileMapper = profileMapper;
        this.sessionTokenService = sessionTokenService;
        this.frontendCallbackUrl = frontendCallbackUrl;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
        throws IOException, ServletException {
        OAuth2AuthenticationToken token = (OAuth2AuthenticationToken) authentication;
        OAuth2User oauthUser = token.getPrincipal();
        String provider = token.getAuthorizedClientRegistrationId();

        SessionPrincipal principal = authUserService.upsertOauthUser(
            AuthProvider.valueOf(provider.toUpperCase()),
            profileMapper.resolveProviderUserId(provider, oauthUser),
            profileMapper.resolveEmail(provider, oauthUser),
            profileMapper.resolveDisplayName(provider, oauthUser)
        );

        AuthCookieUtil.addSessionCookie(response, sessionTokenService.issueToken(principal), sessionTokenService.getTtlSeconds());
        response.sendRedirect(frontendCallbackUrl + "?auth=success");
    }
}
