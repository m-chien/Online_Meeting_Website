package com.meetspace.be.recording.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.recording.dto.RecordingResponse;
import com.meetspace.be.recording.service.RecordingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.ResourceRegion;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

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
    @Operation(summary = "Stream recorded video file with HTTP byte-range support for in-browser playback")
    public ResponseEntity<ResourceRegion> streamRecording(
            @PathVariable final String id,
            @RequestHeader final HttpHeaders headers
    ) throws IOException {
        final Resource resource = recordingService.getRecordingResource(id);
        final long contentLength = resource.contentLength();
        final String contentType = recordingService.getContentType(id);
        final MediaType mediaType = MediaTypeFactory.getMediaType(resource)
                .orElseGet(() -> {
                    try {
                        return MediaType.parseMediaType(contentType);
                    } catch (Exception ex) {
                        return MediaType.parseMediaType("video/webm");
                    }
                });

        final List<HttpRange> ranges = headers.getRange();
        final long chunkSize = 2 * 1024 * 1024L; // 2MB streaming chunk

        if (ranges.isEmpty()) {
            final ResourceRegion fullRegion = new ResourceRegion(resource, 0, contentLength);
            return ResponseEntity.status(HttpStatus.OK)
                    .contentType(mediaType)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + recordingService.getDownloadFileName(id) + "\"")
                    .body(fullRegion);
        }

        final HttpRange range = ranges.get(0);
        final long start = range.getRangeStart(contentLength);
        final long end = range.getRangeEnd(contentLength);
        final long rangeLength = Math.min(chunkSize, end - start + 1);
        final ResourceRegion region = new ResourceRegion(resource, start, rangeLength);

        return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                .contentType(mediaType)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + recordingService.getDownloadFileName(id) + "\"")
                .body(region);
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Download recorded video file")
    public ResponseEntity<Resource> downloadRecording(@PathVariable final String id) {
        final Resource resource = recordingService.getRecordingResource(id);
        final String downloadName = recordingService.getDownloadFileName(id);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloadName + "\"")
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete recording")
    public ResponseEntity<ApiResponse<Void>> deleteRecording(@PathVariable final String id) {
        recordingService.deleteRecording(id);
        return ResponseEntity.ok(ApiResponse.ok("Recording deleted successfully"));
    }
}

