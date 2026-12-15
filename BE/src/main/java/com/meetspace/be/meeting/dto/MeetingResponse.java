package com.meetspace.be.meeting.dto;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.MeetingType;
import com.meetspace.be.common.enums.MeetingVisibility;
import com.meetspace.be.meeting.entity.Meeting;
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
public class MeetingResponse {

    private String id;
    private String meetingCode;
    private String title;
    private String description;
    private MeetingType meetingType;
    private MeetingStatus status;
    private MeetingVisibility visibility;
    private boolean hasPassword;
    private Instant scheduledStartAt;
    private Instant scheduledEndAt;
    private Instant startedAt;
    private Instant endedAt;
    private boolean waitingRoomEnabled;
    private boolean allowGuest;
    private boolean allowChat;
    private boolean allowScreenShare;
    private boolean allowRecording;
    private boolean locked;
    private UserResponse host;
    private int participantCount;
    private Instant createdAt;
    private Instant updatedAt;

    public static MeetingResponse fromEntity(final Meeting meeting) {
        return fromEntity(meeting, 0);
    }

    public static MeetingResponse fromEntity(final Meeting meeting, final int participantCount) {
        if (meeting == null) {
            return null;
        }
        return MeetingResponse.builder()
                .id(meeting.getId())
                .meetingCode(meeting.getMeetingCode())
                .title(meeting.getTitle())
                .description(meeting.getDescription())
                .meetingType(meeting.getMeetingType())
                .status(meeting.getStatus())
                .visibility(meeting.getVisibility())
                .hasPassword(meeting.getPasswordHash() != null && !meeting.getPasswordHash().isBlank())
                .scheduledStartAt(meeting.getScheduledStartAt())
                .scheduledEndAt(meeting.getScheduledEndAt())
                .startedAt(meeting.getStartedAt())
                .endedAt(meeting.getEndedAt())
                .waitingRoomEnabled(meeting.isWaitingRoomEnabled())
                .allowGuest(meeting.isAllowGuest())
                .allowChat(meeting.isAllowChat())
                .allowScreenShare(meeting.isAllowScreenShare())
                .allowRecording(meeting.isAllowRecording())
                .locked(meeting.isLocked())
                .host(UserResponse.fromEntity(meeting.getHost()))
                .participantCount(participantCount)
                .createdAt(meeting.getCreatedAt())
                .updatedAt(meeting.getUpdatedAt())
                .build();
    }
}
