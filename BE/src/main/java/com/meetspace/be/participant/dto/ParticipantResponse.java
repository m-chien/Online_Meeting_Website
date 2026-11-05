package com.meetspace.be.participant.dto;

import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.participant.entity.MeetingParticipant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ParticipantResponse {

    private String id;
    private String meetingId;
    private String userId;
    private String displayName;
    private String email;
    private ParticipantRole role;
    private ParticipantStatus status;
    private Instant joinedAt;
    private Instant leftAt;

    public static ParticipantResponse fromEntity(final MeetingParticipant participant) {
        if (participant == null) {
            return null;
        }
        return ParticipantResponse.builder()
                .id(participant.getId())
                .meetingId(participant.getMeeting() != null ? participant.getMeeting().getId() : null)
                .userId(participant.getUser() != null ? participant.getUser().getId() : null)
                .displayName(participant.getDisplayName())
                .email(participant.getEmail())
                .role(participant.getRole())
                .status(participant.getStatus())
                .joinedAt(participant.getJoinedAt())
                .leftAt(participant.getLeftAt())
                .build();
    }
}
