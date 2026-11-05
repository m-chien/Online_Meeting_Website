package com.meetspace.be.meeting.dto;

import com.meetspace.be.common.enums.MeetingVisibility;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class CreateScheduledMeetingRequest {

    @NotBlank(message = "Meeting title is required")
    @Size(max = 200, message = "Meeting title cannot exceed 200 characters")
    private String title;

    @Size(max = 1000, message = "Description cannot exceed 1000 characters")
    private String description;

    @NotNull(message = "Scheduled start time is required")
    @Future(message = "Scheduled start time must be in the future")
    private Instant scheduledStartAt;

    @NotNull(message = "Scheduled end time is required")
    private Instant scheduledEndAt;

    @Size(max = 50, message = "Password cannot exceed 50 characters")
    private String meetingPassword;

    @Builder.Default
    private MeetingVisibility visibility = MeetingVisibility.LINK_ACCESS;

    @Builder.Default
    private Boolean waitingRoomEnabled = false;

    @Builder.Default
    private Boolean allowGuest = true;

    @Builder.Default
    private Boolean allowChat = true;

    @Builder.Default
    private Boolean allowScreenShare = true;

    @Builder.Default
    private Boolean allowRecording = true;
}

