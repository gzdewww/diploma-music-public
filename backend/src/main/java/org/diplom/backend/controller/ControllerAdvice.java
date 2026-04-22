package org.diplom.backend.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.ConstraintViolationException;
import java.sql.SQLException;
import java.util.stream.Collectors;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.diplom.backend.vo.ExceptionResponseVo;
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
    public ResponseEntity<ExceptionResponseVo> baseBadRequest(Exception exception) {
        return new ResponseEntity<>(new ExceptionResponseVo(exception.getMessage()), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ExceptionResponseVo> invalidBody(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult()
            .getFieldErrors()
            .stream()
            .map(error -> error.getField() + ": " + error.getDefaultMessage())
            .collect(Collectors.joining("; "));
        return new ResponseEntity<>(new ExceptionResponseVo(message), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ExceptionResponseVo> responseStatus(ResponseStatusException exception) {
        return new ResponseEntity<>(new ExceptionResponseVo(exception.getReason()), exception.getStatusCode());
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ExceptionResponseVo> entityNotFound(EntityNotFoundException exception) {
        return new ResponseEntity<>(new ExceptionResponseVo(exception.getMessage()), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(SQLException.class)
    public ResponseEntity<ExceptionResponseVo> sqlException(Exception exception) {
        if (StringUtils.containsIgnoreCase(exception.getMessage(), "duplicate key value violates unique constraint")) {
            String details = exception.getMessage().substring(exception.getMessage().indexOf("Подробности:"));
            return new ResponseEntity<>(new ExceptionResponseVo("Нарушено ограничение уникальности. " + details), HttpStatus.BAD_REQUEST);
        }
        return new ResponseEntity<>(new ExceptionResponseVo(exception.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(StaleObjectStateException.class)
    public ResponseEntity<ExceptionResponseVo> staleObjectState(StaleObjectStateException exception) {
        return new ResponseEntity<>(new ExceptionResponseVo(exception.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ExceptionResponseVo> unexpected(Exception exception) {
        return new ResponseEntity<>(new ExceptionResponseVo(exception.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
