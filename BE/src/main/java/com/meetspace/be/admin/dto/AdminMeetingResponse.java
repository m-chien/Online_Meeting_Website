package com.meetspace.be.admin.dto;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.MeetingType;
import com.meetspace.be.common.enums.MeetingVisibility;
import com.meetspace.be.meeting.entity.Meeting;

import java.time.Instant;

public record AdminMeetingResponse(
        String id,
        String meetingCode,
        String title,
        String description,
        MeetingType meetingType,
        MeetingStatus status,
        MeetingVisibility visibility,
        String hostId,
        String hostName,
        String hostEmail,
        Instant scheduledStartAt,
        Instant scheduledEndAt,
        Instant startedAt,
        Instant endedAt,
        boolean locked,
        Instant createdAt,
        Instant updatedAt
) {
    public static AdminMeetingResponse fromEntity(final Meeting meeting) {
        return new AdminMeetingResponse(
                meeting.getId(),
                meeting.getMeetingCode(),
                meeting.getTitle(),
                meeting.getDescription(),
                meeting.getMeetingType(),
                meeting.getStatus(),
                meeting.getVisibility(),
                meeting.getHost() != null ? meeting.getHost().getId() : null,
                meeting.getHost() != null ? meeting.getHost().getFullName() : null,
                meeting.getHost() != null ? meeting.getHost().getEmail() : null,
                meeting.getScheduledStartAt(),
                meeting.getScheduledEndAt(),
                meeting.getStartedAt(),
                meeting.getEndedAt(),
                meeting.isLocked(),
                meeting.getCreatedAt(),
                meeting.getUpdatedAt()
        );
    }
}
