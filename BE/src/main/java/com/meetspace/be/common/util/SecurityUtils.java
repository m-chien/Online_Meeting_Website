package com.meetspace.be.common.util;

import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.security.principal.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static Optional<UserPrincipal> getCurrentUserPrincipal() {
        final Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal) {
            return Optional.of(principal);
        }
        return Optional.empty();
    }

    public static String getCurrentUserId() {
        return getCurrentUserPrincipal()
                .map(UserPrincipal::getId)
                .orElseThrow(() -> new BusinessException("UNAUTHENTICATED", "User is not authenticated", HttpStatus.UNAUTHORIZED));
    }

    public static Optional<String> getOptionalCurrentUserId() {
        return getCurrentUserPrincipal().map(UserPrincipal::getId);
    }
}
