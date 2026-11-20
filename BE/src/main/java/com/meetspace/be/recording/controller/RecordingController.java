package com.meetspace.be.recording.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.recording.dto.RecordingResponse;
import com.meetspace.be.recording.service.RecordingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/recordings")
@RequiredArgsConstructor
@Tag(name = "Recordings Management", description = "Endpoints for uploading, streaming, listing, and downloading meeting recordings")
public class RecordingController {

    private final RecordingService recordingService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload recorded video file from meeting room")
    public ResponseEntity<ApiResponse<RecordingResponse>> uploadRecording(
            @RequestParam("meetingId") final String meetingId,
            @RequestParam(value = "title", required = false) final String title,
            @RequestParam(value = "hostName", required = false) final String hostName,
            @RequestParam(value = "duration", required = false) final String duration,
            @RequestPart("file") final MultipartFile file
    ) throws IOException {
        final RecordingResponse response = recordingService.saveRecording(meetingId, title, hostName, duration, file);
        return ResponseEntity.ok(ApiResponse.ok("Recording uploaded successfully", response));
    }

    @GetMapping
    @Operation(summary = "List all recordings stored in database")
    public ResponseEntity<ApiResponse<PageResponse<RecordingResponse>>> listRecordings(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) final Pageable pageable
    ) {
        final PageResponse<RecordingResponse> page = PageResponse.of(recordingService.listRecordings(pageable));
        return ResponseEntity.ok(ApiResponse.ok(page));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get single recording metadata")
    public ResponseEntity<ApiResponse<RecordingResponse>> getRecording(@PathVariable final String id) {
        return ResponseEntity.ok(ApiResponse.ok(recordingService.getRecordingById(id)));
    }

    @GetMapping("/{id}/stream")
    @Operation(summary = "Stream recorded video file directly to video player")
    public ResponseEntity<Resource> streamRecording(@PathVariable final String id) {
        final Resource resource = recordingService.getRecordingResource(id);
        final String contentType = recordingService.getContentType(id);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"recording.webm\"")
                .body(resource);
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Download recorded video file")
    public ResponseEntity<Resource> downloadRecording(@PathVariable final String id) {
        final Resource resource = recordingService.getRecordingResource(id);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"meetspace-recording.webm\"")
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete recording")
    public ResponseEntity<ApiResponse<Void>> deleteRecording(@PathVariable final String id) {
        recordingService.deleteRecording(id);
        return ResponseEntity.ok(ApiResponse.ok("Recording deleted successfully"));
    }
}

