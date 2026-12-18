package com.meetspace.be.admin.dto;

import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.user.entity.AppUser;

import java.time.Instant;

public record AdminUserResponse(
        String id,
        String fullName,
        String email,
        String avatarUrl,
        AccountRole accountRole,
        boolean enabled,
        Instant createdAt,
        Instant updatedAt
) {
    public static AdminUserResponse fromEntity(final AppUser user) {
        return new AdminUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getAvatarUrl(),
                user.getAccountRole(),
                user.isEnabled(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
