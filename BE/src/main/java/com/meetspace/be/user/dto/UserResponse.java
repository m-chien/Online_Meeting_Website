package com.meetspace.be.user.dto;

import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.user.entity.AppUser;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private String id;
    private String fullName;
    private String email;
    private String avatarUrl;
    private String bio;
    private boolean emailNotifs;
    private boolean reminderNotifs;
    private boolean pushNotifs;
    private AccountRole accountRole;
    private Instant createdAt;

    public static UserResponse fromEntity(final AppUser user) {
        if (user == null) {
            return null;
        }
        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .emailNotifs(user.isEmailNotifs())
                .reminderNotifs(user.isReminderNotifs())
                .pushNotifs(user.isPushNotifs())
                .accountRole(user.getAccountRole())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
