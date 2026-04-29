package org.diplom.backend.common;

public record ApiErrorResponse(String message, Object details) {
    public ApiErrorResponse(String message) {
        this(message, null);
    }
}
