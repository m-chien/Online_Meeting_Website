package com.meetspace.be.webrtc.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.webrtc.dto.WebRTCSignalMessage;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Slf4j
@RestController
@RequiredArgsConstructor
public class WebRTCWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;

    private static final int MAX_ROOM_SIGNALS = 200;
    private final AtomicLong seqGenerator = new AtomicLong(0);
    private final Map<String, Deque<SignalEnvelope>> roomSignals = new ConcurrentHashMap<>();

    @Data
    @AllArgsConstructor
    public static class SignalEnvelope {
        private long seq;
        private WebRTCSignalMessage signal;
    }

    @MessageMapping("/meetings/{meetingId}/webrtc.signal")
    public void routeWebRTCSignal(
            @DestinationVariable final String meetingId,
            @Payload final WebRTCSignalMessage message
    ) {
        log.debug("Routing WS WebRTC signal for meeting {}: type={}, sender={}, target={}",
                meetingId, message.getType(), message.getSenderId(), message.getTargetId());
        appendSignal(meetingId, message);
        messagingTemplate.convertAndSend("/topic/meetings/" + meetingId + "/webrtc", message);
    }

    @PostMapping("/api/v1/meetings/{meetingId}/webrtc/signal")
    public ResponseEntity<ApiResponse<Long>> sendSignalViaHttp(
            @PathVariable final String meetingId,
            @RequestBody final WebRTCSignalMessage message
    ) {
        log.debug("Routing HTTP WebRTC signal for meeting {}: type={}, sender={}, target={}",
                meetingId, message.getType(), message.getSenderId(), message.getTargetId());
        final long seq = appendSignal(meetingId, message);
        messagingTemplate.convertAndSend("/topic/meetings/" + meetingId + "/webrtc", message);
        return ResponseEntity.ok(ApiResponse.ok(seq));
    }

    @GetMapping("/api/v1/meetings/{meetingId}/webrtc/signals")
    public ResponseEntity<ApiResponse<List<SignalEnvelope>>> pollSignals(
            @PathVariable final String meetingId,
            @RequestParam(defaultValue = "0") final long afterSeq
    ) {
        final Deque<SignalEnvelope> deque = roomSignals.get(meetingId);
        if (deque == null) {
            return ResponseEntity.ok(ApiResponse.ok(List.of()));
        }
        final List<SignalEnvelope> result = new ArrayList<>();
        synchronized (deque) {
            for (final SignalEnvelope env : deque) {
                if (env.getSeq() > afterSeq) {
                    result.add(env);
                }
            }
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    /**
     * Broadcast a server-initiated lifecycle signal (e.g. "room-ended") to both STOMP subscribers and HTTP polling clients.
     */
    public void broadcastSystemSignal(final String meetingKey, final WebRTCSignalMessage message) {
        if (meetingKey == null || meetingKey.isBlank() || message == null) {
            return;
        }
        appendSignal(meetingKey, message);
        messagingTemplate.convertAndSend("/topic/meetings/" + meetingKey + "/webrtc", message);
    }

    private long appendSignal(final String meetingId, final WebRTCSignalMessage signal) {
        final long seq = seqGenerator.incrementAndGet();
        final Deque<SignalEnvelope> deque = roomSignals.computeIfAbsent(meetingId, k -> new ArrayDeque<>());
        synchronized (deque) {
            deque.addLast(new SignalEnvelope(seq, signal));
            while (deque.size() > MAX_ROOM_SIGNALS) {
                deque.removeFirst();
            }
        }
        return seq;
    }
}
