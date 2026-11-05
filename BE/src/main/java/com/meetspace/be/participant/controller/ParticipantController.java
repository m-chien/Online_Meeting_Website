package com.meetspace.be.participant.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.participant.dto.JoinMeetingRequest;
import com.meetspace.be.participant.dto.JoinMeetingResponse;
import com.meetspace.be.participant.dto.ParticipantResponse;
import com.meetspace.be.participant.dto.UpdateRoleRequest;
import com.meetspace.be.participant.service.ParticipantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/meetings/{meetingId}/participants")
@RequiredArgsConstructor
@Tag(name = "Participant Management", description = "Endpoints for joining, leaving, and managing meeting participants")
public class ParticipantController {

    private final ParticipantService participantService;

    @PostMapping("/join")
    @Operation(summary = "Join a meeting (as authenticated user or guest) and receive LiveKit media credentials")
    public ResponseEntity<ApiResponse<JoinMeetingResponse>> joinMeeting(
            @PathVariable final String meetingId,
            @Valid @RequestBody final JoinMeetingRequest request
    ) {
        final String optionalUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final JoinMeetingResponse response = participantService.joinMeeting(meetingId, optionalUserId, request);
        return ResponseEntity.ok(ApiResponse.ok("Joined meeting successfully", response));
    }

    @PostMapping("/leave")
    @Operation(summary = "Leave a meeting and disconnect from room")
    public ResponseEntity<ApiResponse<Void>> leaveMeeting(
            @PathVariable final String meetingId,
            @RequestParam final String participantId
    ) {
        final String optionalUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        participantService.leaveMeeting(meetingId, participantId, optionalUserId);
        return ResponseEntity.ok(ApiResponse.ok("Left meeting successfully"));
    }

    @GetMapping
    @Operation(summary = "Get list of all participants in meeting")
    public ResponseEntity<ApiResponse<List<ParticipantResponse>>> getParticipants(@PathVariable final String meetingId) {
        final List<ParticipantResponse> list = participantService.getMeetingParticipants(meetingId);
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @DeleteMapping("/{participantId}")
    @Operation(summary = "Remove/kick a participant from meeting (Host/Co-host only)")
    public ResponseEntity<ApiResponse<Void>> removeParticipant(
            @PathVariable final String meetingId,
            @PathVariable final String participantId
    ) {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        participantService.removeParticipant(meetingId, participantId, currentUserId);
        return ResponseEntity.ok(ApiResponse.ok("Participant removed successfully"));
    }

    @PatchMapping("/{participantId}/role")
    @Operation(summary = "Update participant role e.g. promote to CO_HOST (Host only)")
    public ResponseEntity<ApiResponse<ParticipantResponse>> updateRole(
            @PathVariable final String meetingId,
            @PathVariable final String participantId,
            @Valid @RequestBody final UpdateRoleRequest request
    ) {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final ParticipantResponse updated = participantService.updateParticipantRole(meetingId, participantId, request.getRole(), currentUserId);
        return ResponseEntity.ok(ApiResponse.ok("Role updated successfully", updated));
    }

    @PostMapping("/{participantId}/admit")
    @Operation(summary = "Admit a waiting participant into meeting (Host/Co-host only)")
    public ResponseEntity<ApiResponse<ParticipantResponse>> admitParticipant(
            @PathVariable final String meetingId,
            @PathVariable final String participantId
    ) {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final ParticipantResponse admitted = participantService.admitParticipant(meetingId, participantId, currentUserId);
        return ResponseEntity.ok(ApiResponse.ok("Participant admitted into room", admitted));
    }
}
