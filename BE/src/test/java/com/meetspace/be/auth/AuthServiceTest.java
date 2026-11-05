package com.meetspace.be.auth;

import com.meetspace.be.auth.dto.AuthResult;
import com.meetspace.be.auth.dto.LoginRequest;
import com.meetspace.be.auth.dto.RegisterRequest;
import com.meetspace.be.auth.entity.RefreshToken;
import com.meetspace.be.auth.repository.RefreshTokenRepository;
import com.meetspace.be.auth.service.AuthService;
import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.InvalidTokenException;
import com.meetspace.be.security.jwt.JwtTokenProvider;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @Mock
    private AuthenticationManager authenticationManager;

    @InjectMocks
    private AuthService authService;

    private AppUser sampleUser;

    @BeforeEach
    void setUp() {
        sampleUser = AppUser.builder()
                .id("user-1")
                .email("alex@meetspace.io")
                .fullName("Alex Rivera")
                .passwordHash("hashed_password")
                .accountRole(AccountRole.USER)
                .enabled(true)
                .build();
    }

    @Test
    @DisplayName("register: Success when email does not exist")
    void register_Success() {
        final RegisterRequest request = RegisterRequest.builder()
                .email("alex@meetspace.io")
                .fullName("Alex Rivera")
                .password("Password123!")
                .build();

        when(userRepository.existsByEmail("alex@meetspace.io")).thenReturn(false);
        when(passwordEncoder.encode("Password123!")).thenReturn("encoded_pass");
        when(userRepository.save(any(AppUser.class))).thenReturn(sampleUser);
        when(jwtTokenProvider.generateAccessToken(eq("user-1"), eq("alex@meetspace.io"), anyString())).thenReturn("mock-access-token");
        when(jwtTokenProvider.generateRefreshToken()).thenReturn("mock-refresh-token");
        when(jwtTokenProvider.hashToken("mock-refresh-token")).thenReturn("hashed-refresh-token");
        when(jwtTokenProvider.getRefreshExpiryInstant()).thenReturn(Instant.now().plus(7, ChronoUnit.DAYS));

        final AuthResult result = authService.register(request);

        assertThat(result).isNotNull();
        assertThat(result.getAuthResponse().getAccessToken()).isEqualTo("mock-access-token");
        assertThat(result.getRawRefreshToken()).isEqualTo("mock-refresh-token");
        assertThat(result.getAuthResponse().getUser().getEmail()).isEqualTo("alex@meetspace.io");
        verify(userRepository, times(1)).save(any(AppUser.class));
        verify(refreshTokenRepository, times(1)).save(any(RefreshToken.class));
    }

    @Test
    @DisplayName("register: Throws BusinessException when email already exists")
    void register_ConflictEmail() {
        final RegisterRequest request = RegisterRequest.builder()
                .email("alex@meetspace.io")
                .fullName("Alex Rivera")
                .password("Password123!")
                .build();

        when(userRepository.existsByEmail("alex@meetspace.io")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Email address is already in use");

        verify(userRepository, never()).save(any(AppUser.class));
    }

    @Test
    @DisplayName("login: Success with valid credentials")
    void login_Success() {
        final LoginRequest request = LoginRequest.builder()
                .email("alex@meetspace.io")
                .password("Password123!")
                .build();

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(null);
        when(userRepository.findByEmail("alex@meetspace.io")).thenReturn(Optional.of(sampleUser));
        when(jwtTokenProvider.generateAccessToken(eq("user-1"), eq("alex@meetspace.io"), anyString())).thenReturn("mock-access-token");
        when(jwtTokenProvider.generateRefreshToken()).thenReturn("mock-refresh-token");
        when(jwtTokenProvider.hashToken("mock-refresh-token")).thenReturn("hashed-refresh-token");
        when(jwtTokenProvider.getRefreshExpiryInstant()).thenReturn(Instant.now().plus(7, ChronoUnit.DAYS));

        final AuthResult result = authService.login(request);

        assertThat(result).isNotNull();
        assertThat(result.getAuthResponse().getAccessToken()).isEqualTo("mock-access-token");
        assertThat(result.getRawRefreshToken()).isEqualTo("mock-refresh-token");
    }

    @Test
    @DisplayName("refresh: Rotates refresh token and returns new tokens")
    void refresh_Success() {
        final String rawOldToken = "old-raw-token";
        final String hashedOldToken = "hashed-old-token";

        final RefreshToken existingToken = RefreshToken.builder()
                .id("token-10")
                .user(sampleUser)
                .tokenHash(hashedOldToken)
                .expiresAt(Instant.now().plus(2, ChronoUnit.DAYS))
                .build();

        when(jwtTokenProvider.hashToken(rawOldToken)).thenReturn(hashedOldToken);
        when(refreshTokenRepository.findByTokenHash(hashedOldToken)).thenReturn(Optional.of(existingToken));
        when(jwtTokenProvider.generateAccessToken(eq("user-1"), eq("alex@meetspace.io"), anyString())).thenReturn("new-access-token");
        when(jwtTokenProvider.generateRefreshToken()).thenReturn("new-refresh-token");
        when(jwtTokenProvider.hashToken("new-refresh-token")).thenReturn("hashed-new-refresh-token");
        when(jwtTokenProvider.getRefreshExpiryInstant()).thenReturn(Instant.now().plus(7, ChronoUnit.DAYS));

        final AuthResult result = authService.refresh(rawOldToken);

        assertThat(result).isNotNull();
        assertThat(result.getAuthResponse().getAccessToken()).isEqualTo("new-access-token");
        assertThat(result.getRawRefreshToken()).isEqualTo("new-refresh-token");
        assertThat(existingToken.getRevokedAt()).isNotNull();
        verify(refreshTokenRepository, times(2)).save(any(RefreshToken.class));
    }

    @Test
    @DisplayName("refresh: Throws InvalidTokenException when token is revoked")
    void refresh_RevokedToken() {
        final String rawOldToken = "revoked-token";
        final String hashedToken = "hashed-revoked-token";

        final RefreshToken revokedToken = RefreshToken.builder()
                .id("token-10")
                .user(sampleUser)
                .tokenHash(hashedToken)
                .expiresAt(Instant.now().plus(2, ChronoUnit.DAYS))
                .revokedAt(Instant.now().minus(1, ChronoUnit.HOURS))
                .build();

        when(jwtTokenProvider.hashToken(rawOldToken)).thenReturn(hashedToken);
        when(refreshTokenRepository.findByTokenHash(hashedToken)).thenReturn(Optional.of(revokedToken));

        assertThatThrownBy(() -> authService.refresh(rawOldToken))
                .isInstanceOf(InvalidTokenException.class)
                .hasMessageContaining("expired or revoked");
    }

    @Test
    @DisplayName("logout: Revokes specific token and all user tokens")
    void logout_Success() {
        final String rawToken = "sample-token";
        final String hashedToken = "hashed-token";
        final RefreshToken activeToken = RefreshToken.builder()
                .id("token-1")
                .tokenHash(hashedToken)
                .expiresAt(Instant.now().plus(1, ChronoUnit.DAYS))
                .build();

        when(jwtTokenProvider.hashToken(rawToken)).thenReturn(hashedToken);
        when(refreshTokenRepository.findByTokenHash(hashedToken)).thenReturn(Optional.of(activeToken));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(sampleUser));
        when(refreshTokenRepository.findByUserAndRevokedAtIsNull(sampleUser)).thenReturn(List.of(activeToken));

        authService.logout(rawToken, "user-1");

        assertThat(activeToken.getRevokedAt()).isNotNull();
        verify(refreshTokenRepository, atLeastOnce()).save(any(RefreshToken.class));
    }
}
