package org.diplom.backend.auth;

import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;


@Component
public class OAuthProfileMapper {

    public String resolveProviderUserId(String provider, OAuth2User user) {
        return switch (provider.toLowerCase()) {
            case "google" -> user.getAttribute("sub");
            case "vk" -> {
                String id = user.getAttribute("id");
                yield id != null ? id : String.valueOf(user.getAttributes().get("user_id"));
            }
            default -> user.getName();
        };
    }

    public String resolveEmail(String provider, OAuth2User user) {
        String email = user.getAttribute("email");
        if (email != null && !email.isBlank()) {
            return email;
        }
        if ("vk".equalsIgnoreCase(provider)) {
            Object emailCandidate = user.getAttributes().get("email");
            if (emailCandidate != null) {
                return String.valueOf(emailCandidate);
            }
            String id = resolveProviderUserId(provider, user);
            return "vk_" + id + "@oauth.local";
        }
        throw new IllegalArgumentException("OAuth provider did not return email");
    }

    public String resolveDisplayName(String provider, OAuth2User user) {
        if ("google".equalsIgnoreCase(provider)) {
            String name = user.getAttribute("name");
            return name != null ? name : user.getAttribute("email");
        }

        if ("vk".equalsIgnoreCase(provider)) {
            String firstName = user.getAttribute("first_name");
            String lastName = user.getAttribute("last_name");
            String fullName = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
            if (!fullName.isBlank()) {
                return fullName;
            }
        }

        String name = user.getAttribute("name");
        if (name != null && !name.isBlank()) {
            return name;
        }
        String login = user.getAttribute("login");
        if (login != null && !login.isBlank()) {
            return login;
        }

        return resolveEmail(provider, user);
    }
}
