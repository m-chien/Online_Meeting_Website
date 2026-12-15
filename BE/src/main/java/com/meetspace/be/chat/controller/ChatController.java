package com.meetspace.be.chat.controller;

import com.meetspace.be.chat.dto.ChatMessageResponse;
import com.meetspace.be.chat.dto.SendMessagePayload;
import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.chat.service.ChatService;
import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.common.util.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/v1/meetings")
@RequiredArgsConstructor
@Tag(name = "In-Meeting Chat", description = "Endpoints for retrieving chat history, sending messages, and sharing files")
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/{meetingId}/messages")
    @Operation(summary = "Get paginated in-meeting chat message history")
    public ResponseEntity<ApiResponse<PageResponse<ChatMessageResponse>>> getMessages(
            @PathVariable final String meetingId,
            @PageableDefault(size = 50, sort = "sentAt", direction = Sort.Direction.ASC) final Pageable pageable
    ) {
        final PageResponse<ChatMessageResponse> page = PageResponse.of(chatService.getMessageHistory(meetingId, pageable));
        return ResponseEntity.ok(ApiResponse.ok(page));
    }

    @PostMapping("/{meetingId}/messages")
    @Operation(summary = "Send in-meeting message via REST fallback")
    public ResponseEntity<ApiResponse<ChatMessageResponse>> sendMessage(
            @PathVariable final String meetingId,
            @RequestParam(required = false) final String participantId,
            @Valid @RequestBody final SendMessagePayload payload
    ) {
        final String currentUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final ChatMessageResponse message = chatService.processAndSendMessage(meetingId, participantId, currentUserId, payload);
        return ResponseEntity.ok(ApiResponse.ok("Message sent successfully", message));
    }

    @PostMapping(value = "/{meetingId}/messages/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload and broadcast a real file attachment in meeting chat")
    public ResponseEntity<ApiResponse<ChatMessageResponse>> uploadAttachment(
            @PathVariable final String meetingId,
            @RequestParam(required = false) final String participantId,
            @RequestParam(required = false) final String senderName,
            @RequestParam(required = false) final String caption,
            @RequestPart("file") final MultipartFile file
    ) throws IOException {
        final String currentUserId = SecurityUtils.getOptionalCurrentUserId().orElse(null);
        final ChatMessageResponse message = chatService.uploadAndSendAttachment(
                meetingId,
                participantId,
                currentUserId,
                senderName,
                caption,
                file
        );
        return ResponseEntity.ok(ApiResponse.ok("Attachment uploaded successfully", message));
    }

    @GetMapping("/attachments/{messageId}")
    @Operation(summary = "Preview or download a chat file attachment")
    public ResponseEntity<Resource> serveAttachment(
            @PathVariable final String messageId,
            @RequestParam(defaultValue = "false") final boolean download
    ) {
        final MeetingMessage message = chatService.getAttachmentMessage(messageId);
        final Resource resource = chatService.getAttachmentResource(message);
        final String contentType = message.getAttachment().getContentType() != null
                ? message.getAttachment().getContentType()
                : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        final String fileName = message.getAttachment().getFileName() != null
                ? message.getAttachment().getFileName()
                : "attachment";

        final boolean inlineSafe = !download && (contentType.startsWith("image/") || contentType.equals("application/pdf"));
        final ContentDisposition disposition = (inlineSafe ? ContentDisposition.inline() : ContentDisposition.attachment())
                .filename(fileName, StandardCharsets.UTF_8)
                .build();

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(contentType);
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(resource);
    }
}
