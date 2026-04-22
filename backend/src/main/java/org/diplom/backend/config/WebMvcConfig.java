package org.diplom.backend.config;

import java.util.List;
import org.diplom.backend.auth.SessionPrincipalArgumentResolver;
import org.diplom.backend.security.RoleGuardInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final RoleGuardInterceptor roleGuardInterceptor;
    private final SessionPrincipalArgumentResolver sessionPrincipalArgumentResolver;

    public WebMvcConfig(
        RoleGuardInterceptor roleGuardInterceptor,
        SessionPrincipalArgumentResolver sessionPrincipalArgumentResolver
    ) {
        this.roleGuardInterceptor = roleGuardInterceptor;
        this.sessionPrincipalArgumentResolver = sessionPrincipalArgumentResolver;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(roleGuardInterceptor).addPathPatterns("/api/**");
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(sessionPrincipalArgumentResolver);
    }
}
