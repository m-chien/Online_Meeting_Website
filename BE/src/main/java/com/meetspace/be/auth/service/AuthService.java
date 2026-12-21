package com.meetspace.be.auth.service;

import com.meetspace.be.auth.dto.AuthResponse;
import com.meetspace.be.auth.dto.AuthResult;
import com.meetspace.be.auth.dto.LoginRequest;
import com.meetspace.be.auth.dto.OAuthLoginRequest;
import com.meetspace.be.auth.dto.RegisterRequest;
import com.meetspace.be.auth.entity.RefreshToken;
import com.meetspace.be.auth.repository.RefreshTokenRepository;
import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.InvalidTokenException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.security.jwt.JwtTokenProvider;
import com.meetspace.be.user.dto.UserResponse;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResult register(final RegisterRequest request) {
        final String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new BusinessException("EMAIL_ALREADY_EXISTS", "Email address is already in use", HttpStatus.CONFLICT);
        }

        final AppUser user = AppUser.builder()
                .fullName(request.getFullName().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .accountRole(AccountRole.USER)
                .enabled(true)
                .build();

        final AppUser savedUser = userRepository.save(user);

        return createAuthResult(savedUser);
    }

    @Transactional
    public AuthResult login(final LoginRequest request) {
        final String email = request.getEmail().trim().toLowerCase();

        final Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.getPassword())
        );

        final AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        return createAuthResult(user);
    }

    @Transactional
    public AuthResult refresh(final String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidTokenException("Refresh token is missing");
        }

        final String tokenHash = jwtTokenProvider.hashToken(rawRefreshToken);
        final RefreshToken refreshToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new InvalidTokenException("Invalid refresh token"));

        if (!refreshToken.isValid()) {
            throw new InvalidTokenException("Refresh token is expired or revoked");
        }

        if (!refreshToken.getUser().isEnabled()) {
            refreshToken.setRevokedAt(Instant.now());
            refreshTokenRepository.save(refreshToken);
            throw new InvalidTokenException("This account has been disabled");
        }

        // Revoke old token
        refreshToken.setRevokedAt(Instant.now());
        refreshTokenRepository.save(refreshToken);

        // Issue new token pair
        return createAuthResult(refreshToken.getUser());
    }

    @Transactional
    public void logout(final String rawRefreshToken, final String userId) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            final String tokenHash = jwtTokenProvider.hashToken(rawRefreshToken);
            refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(token -> {
                token.setRevokedAt(Instant.now());
                refreshTokenRepository.save(token);
            });
        }

        if (userId != null) {
            userRepository.findById(userId).ifPresent(user -> {
                final List<RefreshToken> activeTokens = refreshTokenRepository.findByUserAndRevokedAtIsNull(user);
                final Instant now = Instant.now();
                activeTokens.forEach(t -> {
                    t.setRevokedAt(now);
                    refreshTokenRepository.save(t);
                });
            });
        }
    }

    @Transactional
    public AuthResult loginWithOAuth(final OAuthLoginRequest request) {
        AppUser user = userRepository.findByEmail(request.getEmail().toLowerCase().trim()).orElse(null);

        if (user == null) {
            user = AppUser.builder()
                    .email(request.getEmail().toLowerCase().trim())
                    .fullName(request.getFullName())
                    .avatarUrl(request.getAvatarUrl() != null ? request.getAvatarUrl() : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80")
                    .accountRole(AccountRole.USER)
                    .passwordHash(passwordEncoder.encode(java.util.UUID.randomUUID().toString()))
                    .enabled(true)
                    .build();
            user = userRepository.save(user);
        } else {
            if (request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()) {
                user.setAvatarUrl(request.getAvatarUrl());
                user = userRepository.save(user);
            }
        }

        return createAuthResult(user);
    }

    private AuthResult createAuthResult(final AppUser user) {
        if (!user.isEnabled()) {
            throw new BusinessException("ACCOUNT_DISABLED", "This account has been disabled", HttpStatus.FORBIDDEN);
        }

        final String accessToken = jwtTokenProvider.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getAccountRole().name()
        );

        final String rawRefreshToken = jwtTokenProvider.generateRefreshToken();
        final String tokenHash = jwtTokenProvider.hashToken(rawRefreshToken);

        final RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(jwtTokenProvider.getRefreshExpiryInstant())
                .build();

        refreshTokenRepository.save(refreshToken);

        final AuthResponse authResponse = AuthResponse.builder()
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(900)
                .user(UserResponse.fromEntity(user))
                .build();

        return new AuthResult(authResponse, rawRefreshToken);
    }
}
