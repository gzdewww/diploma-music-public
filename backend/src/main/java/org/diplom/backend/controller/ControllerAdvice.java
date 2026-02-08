package org.diplom.backend.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.ConstraintViolationException;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.diplom.backend.vo.ExceptionResponseVo;
import org.hibernate.StaleObjectStateException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.sql.SQLException;

@RestControllerAdvice
public class ControllerAdvice {
    @ExceptionHandler({RequiredParameterNotFoundException.class, IncorrectFormatException.class, ConstraintViolationException.class})
    public ResponseEntity<ExceptionResponseVo> baseBadRequest(Exception e) {
        return new ResponseEntity<>(new ExceptionResponseVo(e.getMessage()), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ExceptionResponseVo> entityNotFound(EntityNotFoundException e) {
        return new ResponseEntity<>(new ExceptionResponseVo(e.getMessage()), HttpStatus.NOT_FOUND);
    }

    //todo: доделать
    @ExceptionHandler(SQLException.class)
    public ResponseEntity<ExceptionResponseVo> sqlException(Exception e) {
        if (StringUtils.containsIgnoreCase(e.getMessage(), "duplicate key value violates unique constraint")) {
            String details = e.getMessage().substring(e.getMessage().indexOf("Подробности:"));
            return new ResponseEntity<>(new ExceptionResponseVo("Нарушено ограничение уникальности. " + details), HttpStatus.BAD_REQUEST);
        }
        return new ResponseEntity<>(new ExceptionResponseVo(e.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(StaleObjectStateException.class)
    public ResponseEntity<ExceptionResponseVo> staleObjectState(StaleObjectStateException e) {
        return new ResponseEntity<>(new ExceptionResponseVo(e.getMessage()), HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
