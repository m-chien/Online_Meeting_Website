package com.meetspace.be.invitation.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.meetspace.be.common.enums.InvitationStatus;
import com.meetspace.be.invitation.entity.MeetingInvitation;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class InvitationResponse {

    private String id;
    private String meetingId;
    private String meetingTitle;
    private String meetingCode;
    private String inviteeEmail;
    private String inviterName;
    private InvitationStatus status;
    private Instant expiresAt;
    private String invitationToken; // raw token returned only upon creation
    private Instant createdAt;

    public static InvitationResponse fromEntity(final MeetingInvitation invitation) {
        if (invitation == null) {
            return null;
        }
        return InvitationResponse.builder()
                .id(invitation.getId())
                .meetingId(invitation.getMeeting() != null ? invitation.getMeeting().getId() : null)
                .meetingTitle(invitation.getMeeting() != null ? invitation.getMeeting().getTitle() : null)
                .meetingCode(invitation.getMeeting() != null ? invitation.getMeeting().getMeetingCode() : null)
                .inviteeEmail(invitation.getInviteeEmail())
                .inviterName(invitation.getInviter() != null ? invitation.getInviter().getFullName() : null)
                .status(invitation.getStatus())
                .expiresAt(invitation.getExpiresAt())
                .createdAt(invitation.getCreatedAt())
                .build();
    }
}
