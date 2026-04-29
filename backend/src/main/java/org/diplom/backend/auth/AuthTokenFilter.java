package org.diplom.backend.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.util.Arrays;

@Component
public class AuthTokenFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AuthTokenFilter.class);

    public static final String AUTH_COOKIE_NAME = "dm_session";

    private final SessionTokenService sessionTokenService;
    private final AuthUserService authUserService;

    public AuthTokenFilter(SessionTokenService sessionTokenService, AuthUserService authUserService) {
        this.sessionTokenService = sessionTokenService;
        this.authUserService = authUserService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
        throws ServletException, IOException {
        String token = resolveToken(request);
        if (token == null) {
            filterChain.doFilter(request, response);
            return;
        }

        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                SessionPrincipal principal = authUserService.loadPrincipal(sessionTokenService.verifyAndExtractUserId(token));
                UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (Exception exception) {
                SecurityContextHolder.clearContext();
                String reason = classifyTokenError(exception);
                log.debug("Token rejected [{}] for {} {}", reason, request.getMethod(), request.getRequestURI());
            }
        }

        filterChain.doFilter(request, response);
    }

    private String resolveToken(HttpServletRequest request) {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            return authHeader.substring("Bearer ".length()).trim();
        }

        if (request.getCookies() == null) {
            return null;
        }

        return Arrays.stream(request.getCookies())
            .filter(cookie -> AUTH_COOKIE_NAME.equals(cookie.getName()))
            .map(Cookie::getValue)
            .findFirst()
            .orElse(null);
    }

    private String classifyTokenError(Exception exception) {
        String message = exception.getMessage();
        if (message == null) {
            return "AUTH_PARSE_ERROR";
        }
        String normalized = message.toLowerCase();
        if (normalized.contains("expired")) {
            return "TOKEN_EXPIRED";
        }
        if (normalized.contains("signature") || normalized.contains("malformed") || normalized.contains("invalid")) {
            return "TOKEN_INVALID";
        }
        return "AUTH_PARSE_ERROR";
    }
}
