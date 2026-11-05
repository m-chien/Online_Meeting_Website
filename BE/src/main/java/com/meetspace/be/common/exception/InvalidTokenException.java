package com.meetspace.be.common.exception;

import org.springframework.http.HttpStatus;

public class InvalidTokenException extends BusinessException {

    public InvalidTokenException(final String message) {
        super("INVALID_TOKEN", message, HttpStatus.UNAUTHORIZED);
    }
}

