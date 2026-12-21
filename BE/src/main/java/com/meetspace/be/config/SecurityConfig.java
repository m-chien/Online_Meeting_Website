package com.meetspace.be.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.meetspace.be.common.response.ApiErrorResponse;
import com.meetspace.be.security.jwt.JwtAuthenticationFilter;
import com.meetspace.be.security.service.CustomUserDetailsService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

import java.time.Instant;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final CustomUserDetailsService userDetailsService;
    private final CorsConfigurationSource corsConfigurationSource;
    private final ObjectMapper objectMapper;

    @Bean
    public SecurityFilterChain securityFilterChain(final HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(unauthorizedHandler())
                        .accessDeniedHandler(accessDeniedHandler())
                )
                .authorizeHttpRequests(auth -> auth
                        // Admin APIs are reserved for authenticated administrators.
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        // Authenticated account endpoints under /api/v1/auth
                        .requestMatchers("/api/v1/auth/me", "/api/v1/auth/change-password", "/api/v1/auth/sessions/**").authenticated()
                        // Public authentication & health endpoints
                        .requestMatchers("/", "/api/v1/auth/**", "/error").permitAll()
                        // WebSocket handshake
                        .requestMatchers("/ws/**").permitAll()
                        // Swagger & OpenAPI
                        .requestMatchers(
                                "/swagger-ui/**",
                                "/v3/api-docs/**",
                                "/swagger-ui.html",
                                "/api-docs/**"
                        ).permitAll()
                        // Public guest join verification endpoints & meeting lookup
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/v1/meetings", "/api/v1/meetings/**").permitAll()
                        .requestMatchers(
                                "/api/v1/meetings/*/join",
                                "/api/v1/meetings/*/participants/join",
                                "/api/v1/meetings/*/participants/leave",
                                "/api/v1/meetings/*/messages",
                                "/api/v1/meetings/*/messages/**",
                                "/api/v1/meetings/attachments/**",
                                "/api/v1/meetings/*/polls",
                                "/api/v1/meetings/*/polls/**",
                                "/api/v1/meetings/*/whiteboard",
                                "/api/v1/meetings/*/whiteboard/**",
                                "/api/v1/meetings/*/webrtc/**"
                        ).permitAll()
                        // Playback can be shared, while uploads and deletion require a signed-in host/admin.
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/v1/recordings/**").permitAll()
                        .requestMatchers("/api/v1/recordings/**").authenticated()
                        // Public invitation responses
                        .requestMatchers("/api/v1/invitations/accept", "/api/v1/invitations/decline").permitAll()
                        // All other APIs require authentication
                        .anyRequest().authenticated()
                )
                .authenticationProvider(authenticationProvider())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        final DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(final AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public AuthenticationEntryPoint unauthorizedHandler() {
        return (request, response, authException) -> {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);

            final ApiErrorResponse errorResponse = ApiErrorResponse.builder()
                    .success(false)
                    .code("UNAUTHORIZED")
                    .message(authException.getMessage() != null ? authException.getMessage() : "Authentication token is missing or invalid")
                    .timestamp(Instant.now())
                    .build();

            response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
        };
    }

    @Bean
    public AccessDeniedHandler accessDeniedHandler() {
        return (request, response, accessDeniedException) -> {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);

            final ApiErrorResponse errorResponse = ApiErrorResponse.builder()
                    .success(false)
                    .code("ACCESS_DENIED")
                    .message("You do not have permission to access this resource")
                    .timestamp(Instant.now())
                    .build();

            response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
        };
    }
}
