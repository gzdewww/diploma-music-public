package org.diplom.backend.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AuthUserRepository extends JpaRepository<AuthUser, UUID> {
    Optional<AuthUser> findByEmailIgnoreCase(String email);

    Optional<AuthUser> findByAuthProviderAndProviderUserId(AuthProvider provider, String providerUserId);
}
