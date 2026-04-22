package org.diplom.backend.auth;

import org.diplom.backend.security.AppRole;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class SessionPrincipal implements UserDetails {
    private final UUID id;
    private final String email;
    private final String displayName;
    private final AppRole role;
    private final boolean verified;

    public SessionPrincipal(UUID id, String email, String displayName, AppRole role, boolean verified) {
        this.id = id;
        this.email = email;
        this.displayName = displayName;
        this.role = role;
        this.verified = verified;
    }

    public UUID getId() { return id; }
    public String getDisplayName() { return displayName; }
    public AppRole getRole() { return role; }
    public boolean isVerified() { return verified; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() { return ""; }

    @Override
    public String getUsername() { return email; }
}
