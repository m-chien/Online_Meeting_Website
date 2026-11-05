package com.meetspace.be.livekit.service;

import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.exception.LiveKitNotConfiguredException;
import com.meetspace.be.livekit.config.LiveKitProperties;
import com.meetspace.be.livekit.dto.LiveKitConnectionDetails;
import io.livekit.server.AccessToken;
import io.livekit.server.RoomJoin;
import io.livekit.server.RoomName;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class LiveKitService {

    private final LiveKitProperties properties;

    public LiveKitConnectionDetails generateConnectionToken(
            final String meetingId,
            final String identity,
            final String displayName,
            final ParticipantRole role
    ) {
        if (!properties.isConfigured()) {
            log.warn("LiveKit credentials not configured. Please set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.");
            throw new LiveKitNotConfiguredException(
                    "LiveKit server is not configured. Video conferencing media tokens cannot be provisioned."
            );
        }

        final String roomName = "meeting-" + meetingId;

        final AccessToken token = new AccessToken(properties.getApiKey(), properties.getApiSecret());
        token.setName(displayName);
        token.setIdentity(identity);

        final RoomJoin roomJoin = new RoomJoin(true);
        final RoomName room = new RoomName(roomName);

        token.addGrants(roomJoin, room);

        final String jwt = token.toJwt();
        final Instant expiresAt = Instant.now().plus(6, ChronoUnit.HOURS);

        return LiveKitConnectionDetails.builder()
                .provider("LIVEKIT")
                .serverUrl(properties.getUrl())
                .roomName(roomName)
                .token(jwt)
                .expiresAt(expiresAt)
                .build();
    }
}

