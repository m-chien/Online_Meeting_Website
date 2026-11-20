package com.meetspace.be.auth.controller;

import com.meetspace.be.auth.dto.AuthResponse;
import com.meetspace.be.auth.dto.AuthResult;
import com.meetspace.be.auth.dto.ChangePasswordRequest;
import com.meetspace.be.auth.dto.ForgotPasswordRequest;
import com.meetspace.be.auth.dto.LoginRequest;
import com.meetspace.be.auth.dto.OAuthLoginRequest;
import com.meetspace.be.auth.dto.RegisterRequest;
import com.meetspace.be.auth.dto.ResetPasswordRequest;
import com.meetspace.be.auth.dto.SessionResponse;
import com.meetspace.be.auth.service.AccountSecurityService;
import com.meetspace.be.auth.service.AuthService;
import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.user.dto.UserResponse;
import com.meetspace.be.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Endpoints for user registration, login, token refresh, and logout")
public class AuthController {

    private static final String REFRESH_TOKEN_COOKIE = "meetspace_refresh_token";

    private final AuthService authService;
    private final UserService userService;
    private final AccountSecurityService accountSecurityService;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @PostMapping("/register")
    @Operation(summary = "Register new user workspace account")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody final RegisterRequest request,
            final HttpServletResponse response
    ) {
        final AuthResult result = authService.register(request);
        setRefreshTokenCookie(response, result.getRawRefreshToken(), 7 * 24 * 60 * 60);
        return new ResponseEntity<>(ApiResponse.ok("User registered successfully", result.getAuthResponse()), HttpStatus.CREATED);
    }

    @PostMapping("/login")
    @Operation(summary = "Login to workspace with email and password")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody final LoginRequest request,
            final HttpServletResponse response
    ) {
        final AuthResult result = authService.login(request);
        setRefreshTokenCookie(response, result.getRawRefreshToken(), 7 * 24 * 60 * 60);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", result.getAuthResponse()));
    }

    @PostMapping("/oauth/{provider}")
    @Operation(summary = "Login or register using OAuth2 provider (Google or GitHub)")
    public ResponseEntity<ApiResponse<AuthResponse>> oauthLogin(
            @PathVariable final String provider,
            @Valid @RequestBody final OAuthLoginRequest request,
            final HttpServletResponse response
    ) {
        request.setProvider(provider);
        final AuthResult result = authService.loginWithOAuth(request);
        setRefreshTokenCookie(response, result.getRawRefreshToken(), 7 * 24 * 60 * 60);
        return ResponseEntity.ok(ApiResponse.ok("OAuth login successful", result.getAuthResponse()));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token using HttpOnly refresh token cookie")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            final HttpServletRequest request,
            final HttpServletResponse response
    ) {
        final String rawRefreshToken = extractRefreshTokenFromCookie(request);
        final AuthResult result = authService.refresh(rawRefreshToken);
        setRefreshTokenCookie(response, result.getRawRefreshToken(), 7 * 24 * 60 * 60);
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed successfully", result.getAuthResponse()));
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout and revoke refresh token")
    public ResponseEntity<ApiResponse<Void>> logout(
            final HttpServletRequest request,
            final HttpServletResponse response
    ) {
        final String rawRefreshToken = extractRefreshTokenFromCookie(request);
        final String currentUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);

        authService.logout(rawRefreshToken, currentUserId);
        clearRefreshTokenCookie(response);

        return ResponseEntity.ok(ApiResponse.ok("Logged out successfully"));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user profile")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser() {
        final String userId = SecurityUtils.getCurrentUserId();
        final UserResponse user = userService.getUserProfile(userId);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request password reset code by email")
    public ResponseEntity<ApiResponse<java.util.Map<String, String>>> forgotPassword(
            @Valid @RequestBody final ForgotPasswordRequest request
    ) {
        final String devToken = accountSecurityService.requestPasswordReset(request);
        final java.util.Map<String, String> payload = devToken != null
                ? java.util.Map.of("devResetToken", devToken)
                : java.util.Map.of();
        return ResponseEntity.ok(ApiResponse.ok(
                "Nếu email tồn tại trong hệ thống, mã đặt lại mật khẩu đã được gửi.",
                payload
        ));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using verification token")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody final ResetPasswordRequest request
    ) {
        accountSecurityService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.ok("Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại."));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change current user password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @Valid @RequestBody final ChangePasswordRequest request
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        accountSecurityService.changePassword(userId, request);
        return ResponseEntity.ok(ApiResponse.ok("Đã đổi mật khẩu thành công."));
    }

    @GetMapping("/sessions")
    @Operation(summary = "List active login sessions for current user")
    public ResponseEntity<ApiResponse<java.util.List<SessionResponse>>> listSessions(
            final HttpServletRequest request
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        final String rawRefreshToken = extractRefreshTokenFromCookie(request);
        return ResponseEntity.ok(ApiResponse.ok(accountSecurityService.listActiveSessions(userId, rawRefreshToken)));
    }

    @DeleteMapping("/sessions/{sessionId}")
    @Operation(summary = "Revoke an active login session")
    public ResponseEntity<ApiResponse<Void>> revokeSession(@PathVariable final String sessionId) {
        final String userId = SecurityUtils.getCurrentUserId();
        accountSecurityService.revokeSession(userId, sessionId);
        return ResponseEntity.ok(ApiResponse.ok("Đã thu hồi phiên đăng nhập."));
    }

    private void setRefreshTokenCookie(final HttpServletResponse response, final String token, final int maxAgeSeconds) {
        final Cookie cookie = new Cookie(REFRESH_TOKEN_COOKIE, token);
        cookie.setHttpOnly(true);
        cookie.setSecure(cookieSecure);
        cookie.setPath("/api/v1/auth");
        cookie.setMaxAge(maxAgeSeconds);
        cookie.setAttribute("SameSite", "Lax");
        response.addCookie(cookie);
    }

    private void clearRefreshTokenCookie(final HttpServletResponse response) {
        final Cookie cookie = new Cookie(REFRESH_TOKEN_COOKIE, "");
        cookie.setHttpOnly(true);
        cookie.setSecure(cookieSecure);
        cookie.setPath("/api/v1/auth");
        cookie.setMaxAge(0);
        response.addCookie(cookie);
    }

    private String extractRefreshTokenFromCookie(final HttpServletRequest request) {
        if (request.getCookies() != null) {
            for (final Cookie cookie : request.getCookies()) {
                if (REFRESH_TOKEN_COOKIE.equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }
}

