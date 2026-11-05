package com.meetspace.be.invitation.entity;

import com.meetspace.be.common.enums.InvitationStatus;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.user.entity.AppUser;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "meeting_invitations")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingInvitation {

    @Id
    private String id;

    @DBRef
    private Meeting meeting;

    @DBRef
    private AppUser inviter;

    @DBRef
    private AppUser invitee;

    @Indexed
    private String inviteeEmail;

    @Indexed(unique = true)
    private String invitationTokenHash;

    @Builder.Default
    private InvitationStatus status = InvitationStatus.PENDING;

    private Instant expiresAt;

    private Instant respondedAt;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();

    public boolean isExpired() {
        return expiresAt != null && Instant.now().isAfter(expiresAt);
    }
}
