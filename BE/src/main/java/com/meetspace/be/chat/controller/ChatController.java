package com.meetspace.be.chat.controller;

import com.meetspace.be.chat.dto.ChatMessageResponse;
import com.meetspace.be.chat.dto.SendMessagePayload;
import com.meetspace.be.chat.service.ChatService;
import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.common.util.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/meetings/{meetingId}/messages")
@RequiredArgsConstructor
@Tag(name = "In-Meeting Chat", description = "Endpoints for retrieving chat history and sending messages via REST")
public class ChatController {

    private final ChatService chatService;

    @GetMapping
    @Operation(summary = "Get paginated in-meeting chat message history")
    public ResponseEntity<ApiResponse<PageResponse<ChatMessageResponse>>> getMessages(
            @PathVariable final String meetingId,
            @PageableDefault(size = 50, sort = "sentAt", direction = Sort.Direction.ASC) final Pageable pageable
    ) {
        final PageResponse<ChatMessageResponse> page = PageResponse.of(chatService.getMessageHistory(meetingId, pageable));
        return ResponseEntity.ok(ApiResponse.ok(page));
    }

    @PostMapping
    @Operation(summary = "Send in-meeting message via REST fallback")
    public ResponseEntity<ApiResponse<ChatMessageResponse>> sendMessage(
            @PathVariable final String meetingId,
            @RequestParam final String participantId,
            @Valid @RequestBody final SendMessagePayload payload
    ) {
        final String currentUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final ChatMessageResponse message = chatService.processAndSendMessage(meetingId, participantId, currentUserId, payload);
        return ResponseEntity.ok(ApiResponse.ok("Message sent successfully", message));
    }
}
