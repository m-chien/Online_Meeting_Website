package com.meetspace.be.invitation.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.invitation.dto.CreateInvitationRequest;
import com.meetspace.be.invitation.dto.InvitationResponse;
import com.meetspace.be.invitation.dto.RespondInvitationRequest;
import com.meetspace.be.invitation.service.InvitationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Invitation Management", description = "Endpoints for creating, listing, accepting, and declining meeting invitations")
public class InvitationController {

    private final InvitationService invitationService;

    @PostMapping("/api/v1/meetings/{meetingId}/invitations")
    @Operation(summary = "Create and send an invitation for a meeting")
    public ResponseEntity<ApiResponse<InvitationResponse>> createInvitation(
            @PathVariable final String meetingId,
            @Valid @RequestBody final CreateInvitationRequest request
    ) {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final InvitationResponse response = invitationService.createInvitation(meetingId, currentUserId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Invitation created successfully", response));
    }

    @GetMapping("/api/v1/meetings/{meetingId}/invitations")
    @Operation(summary = "List all invitations sent for a meeting")
    public ResponseEntity<ApiResponse<List<InvitationResponse>>> getMeetingInvitations(
            @PathVariable final String meetingId
    ) {
        final List<InvitationResponse> responses = invitationService.getMeetingInvitations(meetingId);
        return ResponseEntity.ok(ApiResponse.ok("Invitations retrieved successfully", responses));
    }

    @PostMapping("/api/v1/invitations/accept")
    @Operation(summary = "Accept an invitation via invitation token")
    public ResponseEntity<ApiResponse<InvitationResponse>> acceptInvitation(
            @Valid @RequestBody final RespondInvitationRequest request
    ) {
        final String optionalUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final InvitationResponse response = invitationService.acceptInvitation(request.getToken(), optionalUserId);
        return ResponseEntity.ok(ApiResponse.ok("Invitation accepted successfully", response));
    }

    @PostMapping("/api/v1/invitations/decline")
    @Operation(summary = "Decline an invitation via invitation token")
    public ResponseEntity<ApiResponse<InvitationResponse>> declineInvitation(
            @Valid @RequestBody final RespondInvitationRequest request
    ) {
        final InvitationResponse response = invitationService.declineInvitation(request.getToken());
        return ResponseEntity.ok(ApiResponse.ok("Invitation declined successfully", response));
    }
}
