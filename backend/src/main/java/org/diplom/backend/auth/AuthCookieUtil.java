package org.diplom.backend.auth;

import jakarta.servlet.http.HttpServletResponse;

public final class AuthCookieUtil {

    private AuthCookieUtil() {
    }

    public static void addSessionCookie(HttpServletResponse response, String token, long maxAgeSeconds) {
        response.addHeader("Set-Cookie", AuthTokenFilter.AUTH_COOKIE_NAME + "=" + token
            + "; Max-Age=" + maxAgeSeconds
            + "; Path=/; HttpOnly; SameSite=Lax");
    }

    public static void clearSessionCookie(HttpServletResponse response) {
        response.addHeader("Set-Cookie", AuthTokenFilter.AUTH_COOKIE_NAME
            + "=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax");
    }
}
