package com.meetspace.be.auth.entity;

import com.meetspace.be.user.entity.AppUser;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "password_reset_tokens")
public class PasswordResetToken {

    @Id
    private String id;

    @DBRef
    @Indexed
    private AppUser user;

    @Indexed(unique = true)
    private String tokenHash;

    private Instant expiresAt;

    private Instant usedAt;

    @CreatedDate
    private Instant createdAt;

    public boolean isValid() {
        return usedAt == null && expiresAt != null && expiresAt.isAfter(Instant.now());
    }
}
