package com.meetspace.be.user.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.user.dto.UpdateProfileRequest;
import com.meetspace.be.user.dto.UserResponse;
import com.meetspace.be.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "User Management", description = "Endpoints for user profile inspection and updates")
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user profile")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser() {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final UserResponse response = userService.getUserProfile(currentUserId);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PutMapping("/me")
    @Operation(summary = "Update current user profile")
    public ResponseEntity<ApiResponse<UserResponse>> updateProfile(
            @Valid @RequestBody final UpdateProfileRequest request
    ) {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final UserResponse response = userService.updateProfile(currentUserId, request);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated successfully", response));
    }

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload and save user avatar image")
    public ResponseEntity<ApiResponse<UserResponse>> uploadAvatar(
            @RequestParam("file") final MultipartFile file
    ) {
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final UserResponse response = userService.updateAvatar(currentUserId, file);
        return ResponseEntity.ok(ApiResponse.ok("Avatar updated successfully", response));
    }

    @GetMapping("/search")
    @Operation(summary = "Search users by name or email")
    public ResponseEntity<ApiResponse<PageResponse<UserResponse>>> searchUsers(
            @RequestParam(required = false) final String query,
            @PageableDefault(size = 20) final Pageable pageable
    ) {
        final PageResponse<UserResponse> response = PageResponse.of(userService.searchUsers(query, pageable));
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user details by ID")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable final String id) {
        final UserResponse response = userService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}
