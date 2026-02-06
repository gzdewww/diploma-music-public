package org.diplom.backend.exception;

public class RequiredParameterNotFoundException extends RuntimeException {
    public RequiredParameterNotFoundException(String message) {
        super(message);
    }
}
