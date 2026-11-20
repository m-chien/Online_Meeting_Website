package com.meetspace.be.user.entity;

import com.meetspace.be.common.enums.AccountRole;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AppUser {

    @Id
    private String id;

    private String fullName;

    @Indexed(unique = true)
    private String email;

    private String passwordHash;

    private String avatarUrl;

    private String bio;

    @Builder.Default
    private boolean emailNotifs = true;

    @Builder.Default
    private boolean reminderNotifs = true;

    @Builder.Default
    private boolean pushNotifs = false;

    @Builder.Default
    private AccountRole accountRole = AccountRole.USER;

    @Builder.Default
    private boolean enabled = true;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
