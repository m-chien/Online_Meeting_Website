package com.meetspace.be.meeting.controller;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.mail.service.EmailService;
import com.meetspace.be.meeting.dto.CreateInstantMeetingRequest;
import com.meetspace.be.meeting.dto.CreateScheduledMeetingRequest;
import com.meetspace.be.meeting.dto.MeetingResponse;
import com.meetspace.be.meeting.dto.UpdateMeetingRequest;
import com.meetspace.be.meeting.service.MeetingService;
import com.meetspace.be.participant.dto.JoinMeetingRequest;
import com.meetspace.be.participant.dto.JoinMeetingResponse;
import com.meetspace.be.participant.service.ParticipantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/meetings")
@RequiredArgsConstructor
@Tag(name = "Meeting Management", description = "Endpoints for creating, listing, modifying, starting, and ending meetings")
public class MeetingController {

    private final MeetingService meetingService;
    private final ParticipantService participantService;
    private final EmailService emailService;

    @PostMapping("/{meetingId}/join")
    @Operation(summary = "Join meeting endpoint and receive LiveKit connection credentials")
    public ResponseEntity<ApiResponse<JoinMeetingResponse>> joinMeeting(
            @PathVariable final String meetingId,
            @Valid @RequestBody final JoinMeetingRequest request
    ) {
        final String optionalUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final JoinMeetingResponse response = participantService.joinMeeting(meetingId, optionalUserId, request);
        return ResponseEntity.ok(ApiResponse.ok("Joined meeting successfully", response));
    }

    @PostMapping("/instant")
    @Operation(summary = "Create an instant conference meeting")
    public ResponseEntity<ApiResponse<MeetingResponse>> createInstantMeeting(
            @Valid @RequestBody final CreateInstantMeetingRequest request
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse meeting = meetingService.createInstantMeeting(userId, request);
        return new ResponseEntity<>(ApiResponse.ok("Instant meeting created successfully", meeting), HttpStatus.CREATED);
    }

    @PostMapping("/scheduled")
    @Operation(summary = "Schedule a meeting for a future date/time")
    public ResponseEntity<ApiResponse<MeetingResponse>> createScheduledMeeting(
            @Valid @RequestBody final CreateScheduledMeetingRequest request
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse meeting = meetingService.createScheduledMeeting(userId, request);
        return new ResponseEntity<>(ApiResponse.ok("Meeting scheduled successfully", meeting), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "List meetings with optional scope (mine24h, mine), status filter, and search")
    public ResponseEntity<ApiResponse<PageResponse<MeetingResponse>>> listMeetings(
            @RequestParam(required = false) final String scope,
            @RequestParam(required = false) final MeetingStatus status,
            @RequestParam(required = false) final String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final String optionalUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final PageResponse<MeetingResponse> response = PageResponse.of(
                meetingService.listMeetings(scope, optionalUserId, status, search, pageable)
        );
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @GetMapping("/{meetingId}")
    @Operation(summary = "Get detailed meeting information by ID")
    public ResponseEntity<ApiResponse<MeetingResponse>> getMeetingById(@PathVariable final String meetingId) {
        final MeetingResponse meeting = meetingService.getMeetingById(meetingId);
        return ResponseEntity.ok(ApiResponse.ok(meeting));
    }

    @GetMapping("/code/{code}")
    @Operation(summary = "Get meeting information by public meeting code")
    public ResponseEntity<ApiResponse<MeetingResponse>> getMeetingByCode(@PathVariable final String code) {
        final MeetingResponse meeting = meetingService.getMeetingByCode(code);
        return ResponseEntity.ok(ApiResponse.ok(meeting));
    }

    @PatchMapping("/{meetingId}")
    @Operation(summary = "Update meeting settings (Host only)")
    public ResponseEntity<ApiResponse<MeetingResponse>> updateMeeting(
            @PathVariable final String meetingId,
            @Valid @RequestBody final UpdateMeetingRequest request
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse updated = meetingService.updateMeeting(meetingId, userId, request);
        return ResponseEntity.ok(ApiResponse.ok("Meeting updated successfully", updated));
    }

    @PostMapping("/{meetingId}/start")
    @Operation(summary = "Start a scheduled meeting (Host only)")
    public ResponseEntity<ApiResponse<MeetingResponse>> startMeeting(@PathVariable final String meetingId) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse meeting = meetingService.startMeeting(meetingId, userId);
        return ResponseEntity.ok(ApiResponse.ok("Meeting started successfully", meeting));
    }

    @PostMapping("/{meetingId}/end")
    @Operation(summary = "End an ongoing meeting (Host only)")
    public ResponseEntity<ApiResponse<MeetingResponse>> endMeeting(@PathVariable final String meetingId) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse meeting = meetingService.endMeeting(meetingId, userId);
        return ResponseEntity.ok(ApiResponse.ok("Meeting ended successfully", meeting));
    }

    @PostMapping("/{meetingId}/cancel")
    @Operation(summary = "Cancel a scheduled meeting (Host only)")
    public ResponseEntity<ApiResponse<MeetingResponse>> cancelMeeting(@PathVariable final String meetingId) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse meeting = meetingService.cancelMeeting(meetingId, userId);
        return ResponseEntity.ok(ApiResponse.ok("Meeting cancelled successfully", meeting));
    }

    @PostMapping("/{meetingId}/lock")
    @Operation(summary = "Lock or unlock a meeting room (Host only)")
    public ResponseEntity<ApiResponse<MeetingResponse>> updateRoomLock(
            @PathVariable final String meetingId,
            @RequestParam final boolean locked
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        final MeetingResponse meeting = meetingService.updateRoomLock(meetingId, userId, locked);
        return ResponseEntity.ok(ApiResponse.ok(locked ? "Meeting room locked" : "Meeting room unlocked", meeting));
    }

    @PostMapping("/{meetingId}/invite")
    @Operation(summary = "Send invitation email for meeting")
    public ResponseEntity<ApiResponse<Void>> inviteParticipant(
            @PathVariable final String meetingId,
            @RequestParam final String email,
            @RequestParam(required = false) final String joinUrl
    ) {
        final MeetingResponse meeting = meetingService.getMeetingById(meetingId);
        final String effectiveJoinUrl = joinUrl != null ? joinUrl : "http://localhost:3000/meeting/" + meeting.getMeetingCode();
        final String hostName = meeting.getHost() != null ? meeting.getHost().getFullName() : "MeetSpace Host";

        emailService.sendMeetingInvitation(
                email,
                meeting.getTitle(),
                meeting.getMeetingCode(),
                effectiveJoinUrl,
                hostName
        );
        return ResponseEntity.ok(ApiResponse.ok("Invitation email sent successfully"));
    }

    @GetMapping("/history")
    @Operation(summary = "Get past meeting participation history for current user")
    public ResponseEntity<ApiResponse<PageResponse<MeetingResponse>>> getMeetingHistory(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        final PageResponse<MeetingResponse> response = PageResponse.of(meetingService.getUserMeetingHistory(userId, pageable));
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}
