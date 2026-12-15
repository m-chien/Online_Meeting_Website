package com.meetspace.be.poll.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.poll.dto.CreatePollRequest;
import com.meetspace.be.poll.dto.PollResponse;
import com.meetspace.be.poll.dto.VotePollRequest;
import com.meetspace.be.poll.service.PollService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/meetings/{meetingId}/polls")
@RequiredArgsConstructor
@Tag(name = "In-Meeting Polls", description = "Real-time polls inside meeting rooms")
public class PollController {

    private final PollService pollService;

    @GetMapping
    @Operation(summary = "List all polls in a meeting room")
    public ResponseEntity<ApiResponse<List<PollResponse>>> listPolls(@PathVariable final String meetingId) {
        return ResponseEntity.ok(ApiResponse.ok(pollService.listPolls(meetingId)));
    }

    @PostMapping
    @Operation(summary = "Create and broadcast a new live poll")
    public ResponseEntity<ApiResponse<PollResponse>> createPoll(
            @PathVariable final String meetingId,
            @Valid @RequestBody final CreatePollRequest request
    ) {
        final PollResponse created = pollService.createPoll(meetingId, request);
        return new ResponseEntity<>(ApiResponse.ok("Poll created successfully", created), HttpStatus.CREATED);
    }

    @PostMapping("/{pollId}/vote")
    @Operation(summary = "Cast or update a vote in a live poll")
    public ResponseEntity<ApiResponse<PollResponse>> vote(
            @PathVariable final String meetingId,
            @PathVariable final String pollId,
            @Valid @RequestBody final VotePollRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Vote recorded", pollService.vote(meetingId, pollId, request)));
    }

    @PostMapping("/{pollId}/close")
    @Operation(summary = "Close an active poll")
    public ResponseEntity<ApiResponse<PollResponse>> closePoll(
            @PathVariable final String meetingId,
            @PathVariable final String pollId
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Poll closed", pollService.closePoll(meetingId, pollId)));
    }
}
