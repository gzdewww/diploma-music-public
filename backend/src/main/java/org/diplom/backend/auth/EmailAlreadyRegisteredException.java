package org.diplom.backend.auth;

import org.springframework.http.HttpStatus;

public class EmailAlreadyRegisteredException extends AuthException {
    public EmailAlreadyRegisteredException() {
        super(HttpStatus.BAD_REQUEST, "Email is already registered");
    }
}
