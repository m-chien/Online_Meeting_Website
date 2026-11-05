package com.meetspace.be.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String SECURITY_SCHEME_NAME = "Bearer Authentication";

    @Bean
    public OpenAPI meetSpaceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("MeetSpace — Online Meeting Platform REST API")
                        .description("Backend REST API services for video conferencing, authentication, meeting lifecycle, real-time chat, and LiveKit token provisioning.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("MeetSpace Engineering Team")
                                .email("dev@meetspace.io"))
                        .license(new License().name("Apache 2.0").url("https://meetspace.io/terms")))
                .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(SECURITY_SCHEME_NAME, new SecurityScheme()
                                .name(SECURITY_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Provide the JWT Access Token acquired from /api/v1/auth/login")));
    }
}

