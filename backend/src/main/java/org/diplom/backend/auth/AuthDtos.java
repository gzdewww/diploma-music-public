package org.diplom.backend.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.diplom.backend.security.AppRole;

public class AuthDtos {

    public record SessionUserDto(
        String id,
        String email,
        String displayName,
        AppRole role,
        boolean isVerified,
        double tokenBalance,
        String avatarUrl
    ) {
    }

    public record SessionResponse(SessionUserDto user) {
    }

    public record LocalRegisterRequest(
        @Email String email,
        @NotBlank @Size(min = 2, max = 120) String displayName,
        @NotBlank @Size(min = 8, max = 128) String password
    ) {
    }

    public record LocalLoginRequest(
        @Email String email,
        @NotBlank @Size(min = 8, max = 128) String password
    ) {
    }

    public record OauthLoginLinkResponse(String authorizationUrl) {
    }
}
