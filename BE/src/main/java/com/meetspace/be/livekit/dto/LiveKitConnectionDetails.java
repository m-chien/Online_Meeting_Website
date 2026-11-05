package com.meetspace.be.livekit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LiveKitConnectionDetails {

    @Builder.Default
    private String provider = "LIVEKIT";

    private String serverUrl;

    private String roomName;

    private String token;

    private Instant expiresAt;
}

