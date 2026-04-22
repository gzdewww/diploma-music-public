package org.diplom.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class RoleGuardInterceptor implements HandlerInterceptor {

    private static final String ROLE_HEADER = "X-Role";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if (!(handler instanceof HandlerMethod method)) {
            return true;
        }

        AllowedRoles methodRoles = method.getMethodAnnotation(AllowedRoles.class);
        AllowedRoles classRoles = method.getBeanType().getAnnotation(AllowedRoles.class);

        if (methodRoles == null && classRoles == null) {
            return true;
        }

        Set<AppRole> allowed = Arrays.stream(methodRoles != null ? methodRoles.value() : classRoles.value())
            .collect(Collectors.toSet());

        String rawRole = request.getHeader(ROLE_HEADER);
        if (rawRole == null || rawRole.isBlank()) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Missing X-Role header");
            return false;
        }

        try {
            AppRole role = AppRole.valueOf(rawRole.trim().toUpperCase());
            if (!allowed.contains(role)) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Access denied for role " + role);
                return false;
            }
            return true;
        } catch (IllegalArgumentException ex) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Unknown role: " + rawRole);
            return false;
        }
    }
}
