package com.meetspace.be.meeting.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateInstantMeetingRequest {

    @Size(max = 200, message = "Meeting title cannot exceed 200 characters")
    @Builder.Default
    private String title = "Instant Collaboration Sync";

    @Builder.Default
    private Boolean allowGuest = true;

    @Builder.Default
    private Boolean allowChat = true;

    @Builder.Default
    private Boolean allowScreenShare = true;

    @Builder.Default
    private Boolean waitingRoomEnabled = false;
}

