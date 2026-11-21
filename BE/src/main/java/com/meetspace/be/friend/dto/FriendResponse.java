package com.meetspace.be.friend.dto;

import com.meetspace.be.user.dto.UserResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FriendResponse {

    private String friendshipId;
    private UserResponse user;
    /**
     * Relationship state relative to current user:
     * NONE | PENDING_SENT | PENDING_RECEIVED | ACCEPTED
     */
    private String relationStatus;
    private Instant createdAt;
    private Instant updatedAt;
}
