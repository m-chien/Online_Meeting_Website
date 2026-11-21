package com.meetspace.be.friend.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.friend.dto.FriendRequestDto;
import com.meetspace.be.friend.dto.FriendResponse;
import com.meetspace.be.friend.dto.FriendsOverviewResponse;
import com.meetspace.be.friend.service.FriendService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/friends")
@RequiredArgsConstructor
@Tag(name = "Friends & Contacts", description = "Manage friend requests, accept/decline, unfriend and member directory")
public class FriendController {

    private final FriendService friendService;

    @GetMapping
    @Operation(summary = "Get friends list, incoming requests, and outgoing requests")
    public ResponseEntity<ApiResponse<FriendsOverviewResponse>> getFriendsOverview() {
        final String userId = SecurityUtils.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.ok(friendService.getOverview(userId)));
    }

    @GetMapping("/directory")
    @Operation(summary = "Search users with friendship relation status")
    public ResponseEntity<ApiResponse<List<FriendResponse>>> searchDirectory(
            @RequestParam(required = false) final String query
    ) {
        final String userId = SecurityUtils.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.ok(friendService.searchPeopleWithRelation(userId, query)));
    }

    @PostMapping("/request")
    @Operation(summary = "Send a friend request by userId or email")
    public ResponseEntity<ApiResponse<FriendResponse>> sendRequest(@RequestBody final FriendRequestDto request) {
        final String userId = SecurityUtils.getCurrentUserId();
        final FriendResponse created = friendService.sendFriendRequest(userId, request);
        return new ResponseEntity<>(ApiResponse.ok("Đã gửi lời mời kết bạn", created), HttpStatus.CREATED);
    }

    @PostMapping("/{friendshipId}/accept")
    @Operation(summary = "Accept a pending incoming friend request")
    public ResponseEntity<ApiResponse<FriendResponse>> acceptRequest(@PathVariable final String friendshipId) {
        final String userId = SecurityUtils.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.ok("Đã trở thành bạn bè", friendService.acceptRequest(userId, friendshipId)));
    }

    @DeleteMapping("/{friendshipId}")
    @Operation(summary = "Decline, cancel pending request, or unfriend")
    public ResponseEntity<ApiResponse<Void>> removeOrDecline(@PathVariable final String friendshipId) {
        final String userId = SecurityUtils.getCurrentUserId();
        friendService.removeOrDecline(userId, friendshipId);
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật quan hệ kết bạn"));
    }
}
