package org.diplom.backend.auth;

import org.diplom.backend.security.AppRole;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class AuthUserService {

    private final AuthUserRepository authUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    public AuthUserService(AuthUserRepository authUserRepository, PasswordEncoder passwordEncoder, JdbcTemplate jdbcTemplate) {
        this.authUserRepository = authUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    public AuthUser registerLocal(AuthDtos.LocalRegisterRequest request) {
        String email = normalizeEmail(request.email());
        authUserRepository.findByEmailIgnoreCase(email).ifPresent((user) -> {
            throw new EmailAlreadyRegisteredException();
        });

        AuthUser user = new AuthUser();
        user.setEmail(email);
        user.setDisplayName(request.displayName().trim());
        user.setRole(AppRole.PRODUCER);
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setVerified(false);
        return authUserRepository.save(user);
    }

    public SessionPrincipal authenticateLocal(AuthDtos.LocalLoginRequest request) {
        AuthUser user = authUserRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
            .orElseThrow(InvalidCredentialsException::new);

        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        return toPrincipal(user);
    }

    public SessionPrincipal upsertOauthUser(AuthProvider provider, String providerUserId, String email, String displayName) {
        String normalizedEmail = normalizeEmail(email);
        AuthUser user = authUserRepository.findByAuthProviderAndProviderUserId(provider, providerUserId)
            .or(() -> authUserRepository.findByEmailIgnoreCase(normalizedEmail))
            .orElseGet(AuthUser::new);

        user.setEmail(normalizedEmail);
        user.setDisplayName(displayName == null || displayName.isBlank() ? normalizedEmail : displayName.trim());
        if (user.getRole() == null) {
            user.setRole(AppRole.BUYER);
        }
        user.setAuthProvider(provider);
        user.setProviderUserId(providerUserId);
        user.setVerified(true);

        AuthUser saved = authUserRepository.save(user);
        return toPrincipal(saved);
    }

    public SessionPrincipal loadPrincipal(UUID userId) {
        AuthUser user = authUserRepository.findById(userId)
            .orElseThrow(UnauthenticatedSessionException::new);
        return toPrincipal(user);
    }

    public AuthDtos.SessionUserDto toSessionUserDto(SessionPrincipal principal) {
        return new AuthDtos.SessionUserDto(
            principal.getId().toString(),
            principal.getUsername(),
            principal.getDisplayName(),
            principal.getRole(),
            principal.isVerified(),
            resolveTokenBalance(principal.getId()),
            null
        );
    }

    private SessionPrincipal toPrincipal(AuthUser user) {
        return new SessionPrincipal(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole(), user.isVerified());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private double resolveTokenBalance(UUID userId) {
        BigDecimal resolved = jdbcTemplate.queryForObject(
            """
            select coalesce(sum(
                case when direction = 'CREDIT' then amount
                     when direction = 'DEBIT' then -amount
                     else 0
                end
            ), 0)
            from ledger_transactions
            where user_id = ? and status = 'COMPLETED'
            """,
            BigDecimal.class,
            userId.toString()
        );

        return resolved == null ? 0 : resolved.doubleValue();
    }
}
