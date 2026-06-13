package com.hotel.common.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Base class for all business-level exceptions. The {@link GlobalExceptionHandler}
 * maps subclasses to HTTP responses based on the status returned by {@link #getStatus()}.
 */
@Getter
public class BusinessException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public BusinessException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public BusinessException(HttpStatus status, String message) {
        this(status, String.valueOf(status.value()), message);
    }
}
