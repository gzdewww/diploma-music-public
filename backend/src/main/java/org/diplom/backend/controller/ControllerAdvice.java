package org.diplom.backend.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.ConstraintViolationException;
import java.sql.SQLException;
import java.util.stream.Collectors;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.auth.AuthException;
import org.diplom.backend.common.ApiErrorResponse;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.hibernate.StaleObjectStateException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ControllerAdvice {
    @ExceptionHandler({
        RequiredParameterNotFoundException.class,
        IncorrectFormatException.class,
        ConstraintViolationException.class
    })
    public ResponseEntity<ApiErrorResponse> baseBadRequest(Exception exception) {
        return new ResponseEntity<>(new ApiErrorResponse(exception.getMessage()), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> invalidBody(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult()
            .getFieldErrors()
            .stream()
            .map(error -> error.getField() + ": " + error.getDefaultMessage())
            .collect(Collectors.joining("; "));
        return new ResponseEntity<>(new ApiErrorResponse(message), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> responseStatus(ResponseStatusException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(exception.getReason()), exception.getStatusCode());
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> entityNotFound(EntityNotFoundException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(exception.getMessage()), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(SQLException.class)
    public ResponseEntity<ApiErrorResponse> sqlException(Exception exception) {
        if (StringUtils.containsIgnoreCase(exception.getMessage(), "duplicate key value violates unique constraint")) {
            String details = exception.getMessage().substring(exception.getMessage().indexOf("Подробности:"));
            return new ResponseEntity<>(new ApiErrorResponse("Нарушено ограничение уникальности. " + details), HttpStatus.BAD_REQUEST);
        }
        return new ResponseEntity<>(new ApiErrorResponse(exception.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }


    @ExceptionHandler(AuthException.class)
    public ResponseEntity<ApiErrorResponse> auth(AuthException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(exception.getMessage()), exception.getStatus());
    }

    @ExceptionHandler(StaleObjectStateException.class)
    public ResponseEntity<ApiErrorResponse> staleObjectState(StaleObjectStateException exception) {
        return new ResponseEntity<>(new ApiErrorResponse(exception.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> unexpected(Exception exception) {
        return new ResponseEntity<>(new ApiErrorResponse(exception.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
