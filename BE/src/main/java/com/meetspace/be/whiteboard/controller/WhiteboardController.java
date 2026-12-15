package com.meetspace.be.whiteboard.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.whiteboard.dto.WhiteboardElement;
import com.meetspace.be.whiteboard.dto.WhiteboardEvent;
import com.meetspace.be.whiteboard.service.WhiteboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/meetings/{meetingId}/whiteboard")
@RequiredArgsConstructor
@Tag(name = "Collaborative Whiteboard", description = "Endpoints for syncing whiteboard elements in meeting rooms")
public class WhiteboardController {

    private final WhiteboardService whiteboardService;

    @GetMapping
    @Operation(summary = "Get current whiteboard elements for late joiners or reconnects")
    public ResponseEntity<ApiResponse<List<WhiteboardElement>>> getBoard(
            @PathVariable final String meetingId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(whiteboardService.getBoardElements(meetingId)));
    }

    @PostMapping("/events")
    @Operation(summary = "Relay a whiteboard drawing/undo/clear event over HTTP fallback")
    public ResponseEntity<ApiResponse<WhiteboardEvent>> relayEvent(
            @PathVariable final String meetingId,
            @RequestBody final WhiteboardEvent event
    ) {
        return ResponseEntity.ok(ApiResponse.ok(whiteboardService.applyAndBroadcast(meetingId, event)));
    }
}
