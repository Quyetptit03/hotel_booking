package com.hotel.common.base;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.Arrays;

/**
 * Logs a one-line "ready" marker once the application has fully started.
 * This is what scripts and operators grep for in the boot log:
 * <pre>
 *   [HealthLogger] BOOT-OK  port=8080  profiles=[local]
 * </pre>
 */
@Slf4j
@Component
public class HealthLogger implements CommandLineRunner {

    private final Environment environment;
    private final String appName;

    @Value("${server.port:8080}")
    private int serverPort;

    public HealthLogger(Environment environment,
                        @Value("${spring.application.name:hotel-booking-backend}") String appName) {
        this.environment = environment;
        this.appName = appName;
    }

    @Override
    public void run(String... args) {
        log.info("[{}] BOOT-OK  service={}  port={}  profiles={}",
                "HealthLogger",
                appName,
                serverPort,
                Arrays.toString(environment.getActiveProfiles().length == 0
                        ? environment.getDefaultProfiles()
                        : environment.getActiveProfiles()));
    }
}
