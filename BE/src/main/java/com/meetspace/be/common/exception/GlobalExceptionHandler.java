package com.meetspace.be.common.exception;

import com.meetspace.be.common.response.ApiErrorResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiErrorResponse> handleBusinessException(final BusinessException ex) {
        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code(ex.getCode())
                .message(ex.getMessage())
                .timestamp(Instant.now())
                .build();
        return new ResponseEntity<>(response, ex.getStatus());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidationException(final MethodArgumentNotValidException ex) {
        final Map<String, String> fieldErrors = new HashMap<>();
        for (final FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(error.getField(), error.getDefaultMessage());
        }

        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code("VALIDATION_ERROR")
                .message("Validation failed for one or more fields")
                .errors(fieldErrors)
                .timestamp(Instant.now())
                .build();

        return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiErrorResponse> handleBadCredentials(final BadCredentialsException ex) {
        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code("BAD_CREDENTIALS")
                .message("Invalid email or password")
                .timestamp(Instant.now())
                .build();
        return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ApiErrorResponse> handleDisabledAccount(final DisabledException ex) {
        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code("ACCOUNT_DISABLED")
                .message("This account has been disabled")
                .timestamp(Instant.now())
                .build();
        return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(final AccessDeniedException ex) {
        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code("ACCESS_DENIED")
                .message(ex.getMessage() != null ? ex.getMessage() : "Access denied")
                .timestamp(Instant.now())
                .build();
        return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(final DataIntegrityViolationException ex) {
        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code("DATA_INTEGRITY_VIOLATION")
                .message("A database constraint violation occurred (e.g. duplicate key)")
                .timestamp(Instant.now())
                .build();
        return new ResponseEntity<>(response, HttpStatus.CONFLICT);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGenericException(final Exception ex) {
        log.error("Unhandled server exception", ex);
        final ApiErrorResponse response = ApiErrorResponse.builder()
                .success(false)
                .code("INTERNAL_SERVER_ERROR")
                .message("An unexpected error occurred. Please try again later.")
                .timestamp(Instant.now())
                .build();
        return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
    }
}

