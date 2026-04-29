package org.diplom.backend.common;

public record ApiErrorResponse(String code, String message, Object details) {
    public ApiErrorResponse(String code, String message) {
        this(code, message, null);
    }
}
