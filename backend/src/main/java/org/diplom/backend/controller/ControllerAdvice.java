package org.diplom.backend.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.ConstraintViolationException;
import java.sql.SQLException;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.auth.AuthException;
import org.diplom.backend.common.ApiErrorResponse;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.hibernate.StaleObjectStateException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ControllerAdvice {
    private static final Logger log = LoggerFactory.getLogger(ControllerAdvice.class);

    private static final String VALIDATION_ERROR_CODE = "VALIDATION_ERROR";
    private static final String BUSINESS_ERROR_CODE = "BUSINESS_ERROR";
    private static final String NOT_FOUND_ERROR_CODE = "NOT_FOUND";
    private static final String AUTH_ERROR_CODE = "AUTH_ERROR";
    private static final String SQL_ERROR_CODE = "SQL_ERROR";
    private static final String CONFLICT_ERROR_CODE = "CONFLICT_ERROR";
    private static final String INTERNAL_ERROR_CODE = "INTERNAL_ERROR";

    @ExceptionHandler({
        RequiredParameterNotFoundException.class,
        IncorrectFormatException.class,
        ConstraintViolationException.class
    })
    public ResponseEntity<ApiErrorResponse> baseBadRequest(Exception exception) {
        return new ResponseEntity<>(new ApiErrorResponse(VALIDATION_ERROR_CODE, exception.getMessage()), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> invalidBody(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult()
            .getFieldErrors()
            .stream()
            .map(error -> error.getField() + ": " + error.getDefaultMessage())
            .collect(Collectors.joining("; "));
        return new ResponseEntity<>(new ApiErrorResponse(VALIDATION_ERROR_CODE, message), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> responseStatus(ResponseStatusException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(BUSINESS_ERROR_CODE, exception.getReason()), exception.getStatusCode());
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> entityNotFound(EntityNotFoundException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(NOT_FOUND_ERROR_CODE, exception.getMessage()), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(SQLException.class)
    public ResponseEntity<ApiErrorResponse> sqlException(Exception exception) {
        String correlationId = UUID.randomUUID().toString();
        log.error("Database error [correlationId={}]", correlationId, exception);
        if (StringUtils.containsIgnoreCase(exception.getMessage(), "duplicate key value violates unique constraint")) {
            return new ResponseEntity<>(new ApiErrorResponse(
                CONFLICT_ERROR_CODE,
                "Запись с такими данными уже существует.",
                Map.of("conflictType", "UNIQUE_CONSTRAINT", "correlationId", correlationId)
            ), HttpStatus.BAD_REQUEST);
        }
        return new ResponseEntity<>(new ApiErrorResponse(
            SQL_ERROR_CODE,
            "Ошибка при обработке запроса. Попробуйте позже.",
            Map.of("correlationId", correlationId)
        ), HttpStatus.INTERNAL_SERVER_ERROR);
    }


    @ExceptionHandler(AuthException.class)
    public ResponseEntity<ApiErrorResponse> auth(AuthException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(AUTH_ERROR_CODE, exception.getMessage()), exception.getStatus());
    }

    @ExceptionHandler(StaleObjectStateException.class)
    public ResponseEntity<ApiErrorResponse> staleObjectState(StaleObjectStateException exception) {
        String correlationId = UUID.randomUUID().toString();
        log.error("Stale object error [correlationId={}]", correlationId, exception);
        return new ResponseEntity<>(new ApiErrorResponse(
            INTERNAL_ERROR_CODE,
            "Конфликт при обновлении данных. Обновите страницу и повторите попытку.",
            Map.of("correlationId", correlationId)
        ), HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> unexpected(Exception exception) {
        String correlationId = UUID.randomUUID().toString();
        log.error("Unexpected server error [correlationId={}]", correlationId, exception);
        return new ResponseEntity<>(new ApiErrorResponse(
            INTERNAL_ERROR_CODE,
            "Внутренняя ошибка сервера. Попробуйте позже.",
            Map.of("correlationId", correlationId)
        ), HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
