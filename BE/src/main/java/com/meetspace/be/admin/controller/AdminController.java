package com.meetspace.be.admin.controller;

import com.meetspace.be.admin.dto.AdminOverviewResponse;
import com.meetspace.be.admin.dto.AdminAuditLogResponse;
import com.meetspace.be.admin.dto.AdminMeetingResponse;
import com.meetspace.be.admin.dto.AdminRecordingResponse;
import com.meetspace.be.admin.dto.AdminUserResponse;
import com.meetspace.be.admin.dto.UpdateUserStatusRequest;
import com.meetspace.be.admin.service.AdminService;
import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Administrative endpoints")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/overview")
    @Operation(summary = "Get system overview metrics for the admin dashboard")
    public ResponseEntity<ApiResponse<AdminOverviewResponse>> getOverview() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getOverview()));
    }

    @GetMapping("/users")
    @Operation(summary = "List users with administrative filters")
    public ResponseEntity<ApiResponse<PageResponse<AdminUserResponse>>> listUsers(
            @RequestParam(required = false) final String keyword,
            @RequestParam(required = false) final AccountRole role,
            @RequestParam(required = false) final Boolean enabled,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final Page<AdminUserResponse> users = adminService.listUsers(keyword, role, enabled, pageable);
        return ResponseEntity.ok(ApiResponse.ok(PageResponse.of(users)));
    }

    @GetMapping("/users/{id}")
    @Operation(summary = "Get user details for administration")
    public ResponseEntity<ApiResponse<AdminUserResponse>> getUser(@PathVariable final String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getUser(id)));
    }

    @GetMapping("/meetings")
    @Operation(summary = "List meetings with administrative filters")
    public ResponseEntity<ApiResponse<PageResponse<AdminMeetingResponse>>> listMeetings(
            @RequestParam(required = false) final String keyword,
            @RequestParam(required = false) final MeetingStatus status,
            @RequestParam(required = false) final String hostId,
            @RequestParam(required = false) final Instant from,
            @RequestParam(required = false) final Instant to,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final Page<AdminMeetingResponse> meetings = adminService.listMeetings(
                keyword, status, hostId, from, to, pageable
        );
        return ResponseEntity.ok(ApiResponse.ok(PageResponse.of(meetings)));
    }

    @GetMapping("/meetings/{id}")
    @Operation(summary = "Get meeting details for administration")
    public ResponseEntity<ApiResponse<AdminMeetingResponse>> getMeeting(@PathVariable final String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getMeeting(id)));
    }

    @GetMapping("/recordings")
    @Operation(summary = "List recording metadata for administration")
    public ResponseEntity<ApiResponse<PageResponse<AdminRecordingResponse>>> listRecordings(
            @RequestParam(required = false) final String keyword,
            @RequestParam(required = false) final String meetingId,
            @RequestParam(required = false) final Instant from,
            @RequestParam(required = false) final Instant to,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final Page<AdminRecordingResponse> recordings = adminService.listRecordings(
                keyword, meetingId, from, to, pageable
        );
        return ResponseEntity.ok(ApiResponse.ok(PageResponse.of(recordings)));
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "List administrative audit events")
    public ResponseEntity<ApiResponse<PageResponse<AdminAuditLogResponse>>> listAuditLogs(
            @RequestParam(required = false) final String actorId,
            @RequestParam(required = false) final String action,
            @RequestParam(required = false) final String targetId,
            @RequestParam(required = false) final Instant from,
            @RequestParam(required = false) final Instant to,
            @PageableDefault(size = 20, sort = "occurredAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final Page<AdminAuditLogResponse> logs = adminService.listAuditLogs(
                actorId, action, targetId, from, to, pageable
        );
        return ResponseEntity.ok(ApiResponse.ok(PageResponse.of(logs)));
    }

    @PatchMapping("/users/{id}/status")
    @Operation(summary = "Enable or disable a user account")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateUserStatus(
            @PathVariable final String id,
            @Valid @RequestBody final UpdateUserStatusRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.updateUserStatus(id, request.enabled())
        ));
    }

}
