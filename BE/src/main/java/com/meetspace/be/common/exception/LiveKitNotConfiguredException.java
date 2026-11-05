package com.meetspace.be.common.exception;

import org.springframework.http.HttpStatus;

public class LiveKitNotConfiguredException extends BusinessException {

    public LiveKitNotConfiguredException(final String message) {
        super("LIVEKIT_NOT_CONFIGURED", message, HttpStatus.SERVICE_UNAVAILABLE);
    }
}

