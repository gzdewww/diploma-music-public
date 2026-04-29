package org.diplom.backend.common;

public record ApiErrorResponse(String code, String message, String correlationId, Object details) {
    public ApiErrorResponse(String code, String message) {
        this(code, message, null, null);
    }

    public ApiErrorResponse(String code, String message, Object details) {
        this(code, message, null, details);
    }

    public ApiErrorResponse(String code, String message, String correlationId) {
        this(code, message, correlationId, null);
    }
}
