package com.meetspace.be.meeting.dto;

import com.meetspace.be.common.enums.MeetingVisibility;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateMeetingRequest {

    @Size(max = 200, message = "Title cannot exceed 200 characters")
    private String title;

    @Size(max = 1000, message = "Description cannot exceed 1000 characters")
    private String description;

    private Instant scheduledStartAt;

    private Instant scheduledEndAt;

    @Size(max = 50, message = "Password cannot exceed 50 characters")
    private String meetingPassword;

    private MeetingVisibility visibility;

    private Boolean waitingRoomEnabled;

    private Boolean allowGuest;

    private Boolean allowChat;

    private Boolean allowScreenShare;

    private Boolean allowRecording;
}

