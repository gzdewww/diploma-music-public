package org.diplom.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class RoleGuardInterceptor implements HandlerInterceptor {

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

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Authentication is required");
            return false;
        }

        Set<AppRole> allowed = Arrays.stream(methodRoles != null ? methodRoles.value() : classRoles.value())
            .collect(Collectors.toSet());

        boolean hasAllowed = authentication.getAuthorities().stream()
            .map((authority) -> authority.getAuthority())
            .filter((value) -> value.startsWith("ROLE_"))
            .map((value) -> value.substring("ROLE_".length()))
            .map(AppRole::valueOf)
            .anyMatch(allowed::contains);

        if (!hasAllowed) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Access denied");
            return false;
        }

        return true;
    }
}
