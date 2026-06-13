package com.hotel.common.exception;

import org.springframework.http.HttpStatus;

/** Thrown when a requested resource is not found. Maps to HTTP 404. */
public class ResourceNotFoundException extends BusinessException {
    public ResourceNotFoundException(String resource, Object id) {
        super(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND",
              String.format("%s with id '%s' was not found", resource, id));
    }

    public ResourceNotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", message);
    }
}
