package org.diplom.backend.auth;

import org.springframework.http.HttpStatus;

public class UnauthenticatedSessionException extends AuthException {
    public UnauthenticatedSessionException() {
        super(HttpStatus.UNAUTHORIZED, "Authentication is required");
    }
}
