package com.meetspace.be.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class AuthResult {
    private final AuthResponse authResponse;
    private final String rawRefreshToken;
}

