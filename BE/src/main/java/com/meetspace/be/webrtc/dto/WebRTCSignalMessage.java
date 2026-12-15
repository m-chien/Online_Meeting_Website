package com.meetspace.be.webrtc.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebRTCSignalMessage {
    /**
     * Signal types: "user-joined", "offer", "answer", "ice-candidate", "user-left",
     * "media-state", "screen-share", "raise-hand", "mute-all", "kick", "room-lock"
     */
    private String type;
    private String senderId;
    private String senderName;
    private String targetId;  // null or empty indicates broadcast to all
    private Object sdp;       // Session description (offer/answer)
    private Object candidate; // ICE candidate data
    private Boolean isMuted;
    private Boolean isCameraOff;
    private Boolean isHandRaised;
    private Boolean isScreenSharing;
    private Boolean locked;
}

