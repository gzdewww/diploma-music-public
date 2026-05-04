package org.diplom.backend.auth;

import java.util.List;
import java.util.Locale;
import org.diplom.backend.security.AppRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Component
class BootstrapUsersInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(BootstrapUsersInitializer.class);
    private static final String DEFAULT_PASSWORD = "ChangeMe123!";

    private final AuthUserRepository authUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;
    private final Environment environment;

    BootstrapUsersInitializer(
        AuthUserRepository authUserRepository,
        PasswordEncoder passwordEncoder,
        JdbcTemplate jdbcTemplate,
        Environment environment
    ) {
        this.authUserRepository = authUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!environment.getProperty("BOOTSTRAP_USERS_ENABLED", Boolean.class, Boolean.TRUE)) {
            log.info("Bootstrap users initializer is disabled");
            return;
        }

        List<BootstrapUser> users = List.of(
            new BootstrapUser("admin@admin.com", "Admin", AppRole.ADMIN, "BOOTSTRAP_ADMIN_PASSWORD"),
            new BootstrapUser("moder@moder.com", "Moderator", AppRole.MODERATOR, "BOOTSTRAP_MODERATOR_PASSWORD"),
            new BootstrapUser("gzdeww@yandex.ru", "gzdeww", AppRole.PRODUCER, "BOOTSTRAP_PRODUCER_PASSWORD")
        );

        users.forEach(this::ensureUser);
    }

    private void ensureUser(BootstrapUser bootstrapUser) {
        String email = bootstrapUser.email().toLowerCase(Locale.ROOT);
        boolean resetPassword = environment.getProperty("BOOTSTRAP_USERS_RESET_PASSWORDS", Boolean.class, Boolean.FALSE);
        AuthUser user = authUserRepository.findByEmailIgnoreCase(email).orElseGet(AuthUser::new);
        boolean isNew = user.getId() == null;

        user.setEmail(email);
        user.setDisplayName(bootstrapUser.displayName());
        user.setRole(bootstrapUser.role());
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setProviderUserId(null);
        user.setVerified(true);

        if (isNew || resetPassword || !StringUtils.hasText(user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(resolvePassword(bootstrapUser.passwordPropertyName())));
        }

        AuthUser saved = authUserRepository.save(user);
        syncProfileFields(saved);
        log.info("Bootstrap account ready: {} ({})", saved.getEmail(), saved.getRole());
    }

    private String resolvePassword(String specificPropertyName) {
        String specific = environment.getProperty(specificPropertyName);
        if (StringUtils.hasText(specific)) {
            return specific;
        }

        String shared = environment.getProperty("BOOTSTRAP_USERS_DEFAULT_PASSWORD");
        if (StringUtils.hasText(shared)) {
            return shared;
        }

        return DEFAULT_PASSWORD;
    }

    private void syncProfileFields(AuthUser user) {
        jdbcTemplate.update(
            """
            update auth_users
            set verification_status = 'VERIFIED',
                verification_note = null,
                updated_at = now()
            where id = ?
            """,
            user.getId()
        );
    }

    private record BootstrapUser(
        String email,
        String displayName,
        AppRole role,
        String passwordPropertyName
    ) {
    }
}
