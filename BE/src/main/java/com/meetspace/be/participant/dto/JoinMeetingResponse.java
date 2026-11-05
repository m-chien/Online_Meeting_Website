package com.meetspace.be.participant.dto;

import com.meetspace.be.livekit.dto.LiveKitConnectionDetails;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JoinMeetingResponse {

    private ParticipantResponse participant;
    private LiveKitConnectionDetails connection;
}

