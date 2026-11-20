package com.meetspace.be.auth.service;

import com.meetspace.be.auth.dto.ChangePasswordRequest;
import com.meetspace.be.auth.dto.ForgotPasswordRequest;
import com.meetspace.be.auth.dto.ResetPasswordRequest;
import com.meetspace.be.auth.dto.SessionResponse;
import com.meetspace.be.auth.entity.PasswordResetToken;
import com.meetspace.be.auth.entity.RefreshToken;
import com.meetspace.be.auth.repository.PasswordResetTokenRepository;
import com.meetspace.be.auth.repository.RefreshTokenRepository;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.mail.service.EmailService;
import com.meetspace.be.security.jwt.JwtTokenProvider;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccountSecurityService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final EmailService emailService;

    @Value("${app.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Transactional
    public String requestPasswordReset(final ForgotPasswordRequest request) {
        final String email = request.getEmail().toLowerCase(Locale.ROOT).trim();
        final var userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            log.info("Password reset requested for unknown email [{}]", email);
            return null;
        }

        final AppUser user = userOpt.get();
        passwordResetTokenRepository.findByUserAndUsedAtIsNull(user).forEach(existing -> {
            existing.setUsedAt(Instant.now());
            passwordResetTokenRepository.save(existing);
        });

        final String rawToken = UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
        final String tokenHash = jwtTokenProvider.hashToken(rawToken);

        final PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(Instant.now().plus(15, ChronoUnit.MINUTES))
                .build();
        passwordResetTokenRepository.save(resetToken);

        final String base = frontendUrl != null && !frontendUrl.isBlank() ? frontendUrl.replaceAll("/+$", "") : "http://localhost:3000";
        final String resetUrl = base + "/forgot-password?token=" + rawToken;
        emailService.sendPasswordReset(user.getEmail(), rawToken, resetUrl);

        // Return token ONLY when SMTP is not configured so local/dev verification works seamlessly
        return (mailUsername == null || mailUsername.isBlank()) ? rawToken : null;
    }

    @Transactional
    public void resetPassword(final ResetPasswordRequest request) {
        final String normalizedToken = request.getToken().trim().toUpperCase(Locale.ROOT);
        final String tokenHash = jwtTokenProvider.hashToken(normalizedToken);

        final PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException("INVALID_RESET_TOKEN", "Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.", HttpStatus.BAD_REQUEST));

        if (!resetToken.isValid()) {
            throw new BusinessException("EXPIRED_RESET_TOKEN", "Mã đặt lại mật khẩu đã được sử dụng hoặc hết hạn.", HttpStatus.BAD_REQUEST);
        }

        final AppUser user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsedAt(Instant.now());
        passwordResetTokenRepository.save(resetToken);

        // Revoke active sessions upon password reset
        refreshTokenRepository.findByUserAndRevokedAtIsNull(user).forEach(rt -> {
            rt.setRevokedAt(Instant.now());
            refreshTokenRepository.save(rt);
        });
    }

    @Transactional
    public void changePassword(final String userId, final ChangePasswordRequest request) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        final boolean hasPassword = user.getPasswordHash() != null && !user.getPasswordHash().isBlank();
        if (hasPassword) {
            if (request.getCurrentPassword() == null || request.getCurrentPassword().isBlank()
                    || !passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
                throw new BusinessException("INVALID_CURRENT_PASSWORD", "Mật khẩu hiện tại không đúng.", HttpStatus.BAD_REQUEST);
            }
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> listActiveSessions(final String userId, final String rawCurrentRefreshToken) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        final String currentHash = (rawCurrentRefreshToken != null && !rawCurrentRefreshToken.isBlank())
                ? jwtTokenProvider.hashToken(rawCurrentRefreshToken)
                : null;

        final Instant now = Instant.now();
        return refreshTokenRepository.findByUserAndRevokedAtIsNull(user).stream()
                .filter(rt -> rt.getExpiresAt() == null || rt.getExpiresAt().isAfter(now))
                .sorted(Comparator.comparing(RefreshToken::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(rt -> SessionResponse.builder()
                        .id(rt.getId())
                        .createdAt(rt.getCreatedAt())
                        .expiresAt(rt.getExpiresAt())
                        .current(currentHash != null && currentHash.equals(rt.getTokenHash()))
                        .build())
                .toList();
    }

    @Transactional
    public void revokeSession(final String userId, final String sessionId) {
        final RefreshToken token = refreshTokenRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session", "id", sessionId));

        if (token.getUser() == null || !userId.equals(token.getUser().getId())) {
            throw new BusinessException("FORBIDDEN", "Bạn không có quyền thu hồi phiên này.", HttpStatus.FORBIDDEN);
        }

        token.setRevokedAt(Instant.now());
        refreshTokenRepository.save(token);
    }
}
