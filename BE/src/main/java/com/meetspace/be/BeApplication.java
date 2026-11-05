package com.meetspace.be;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

@SpringBootApplication
@EnableMongoAuditing
public class BeApplication {

    public static void main(final String[] args) {
        SpringApplication.run(BeApplication.class, args);
    }
}
