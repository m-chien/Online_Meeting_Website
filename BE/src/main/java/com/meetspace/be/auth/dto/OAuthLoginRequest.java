package com.meetspace.be.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OAuthLoginRequest {
    @NotBlank
    @Email
    private String email;

    @NotBlank
    private String fullName;

    private String avatarUrl;

    @NotBlank
    private String provider; // "google" or "github"

    private String providerId;
}

