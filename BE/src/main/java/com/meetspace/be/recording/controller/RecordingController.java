package com.meetspace.be.recording.controller;

import com.meetspace.be.common.response.ApiResponse;
import com.meetspace.be.common.response.PageResponse;
import com.meetspace.be.recording.dto.RecordingResponse;
import com.meetspace.be.recording.service.RecordingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
    public ResponseEntity<Resource> streamRecording(
            @PathVariable final String id,
            @RequestHeader final HttpHeaders headers
    ) {
        final RecordingService.RecordingObjectInfo metadata = recordingService.getObjectInfo(id);
        final long contentLength = metadata.objectSize();
        final MediaType mediaType = toMediaType(metadata.contentType());
        final String downloadName = recordingService.getDownloadFileName(id);

        final List<HttpRange> ranges = headers.getRange();

        if (ranges.isEmpty()) {
            final RecordingService.RecordingStream stored = recordingService.openStream(metadata, 0, -1);
            final Resource resource = new InputStreamResource(stored.inputStream());
            return ResponseEntity.status(HttpStatus.OK)
                    .contentType(mediaType)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + downloadName + "\"")
                    .contentLength(contentLength)
                    .body(resource);
        }

        final HttpRange range = ranges.get(0);
        final long start = range.getRangeStart(contentLength);
        final long end = range.getRangeEnd(contentLength);
        final long rangeLength = end - start + 1;
        final RecordingService.RecordingStream ranged = recordingService.openStream(metadata, start, rangeLength);
        final Resource resource = new InputStreamResource(ranged.inputStream());

        return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                .contentType(mediaType)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + contentLength)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + downloadName + "\"")
                .contentLength(rangeLength)
                .body(resource);
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Download recorded video file")
    public ResponseEntity<Resource> downloadRecording(@PathVariable final String id) {
        final RecordingService.RecordingObjectInfo metadata = recordingService.getObjectInfo(id);
        final RecordingService.RecordingStream stored = recordingService.openStream(metadata, 0, -1);
        final Resource resource = new InputStreamResource(stored.inputStream());
        final String downloadName = recordingService.getDownloadFileName(id);

        return ResponseEntity.ok()
                .contentType(toMediaType(stored.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloadName + "\"")
                .contentLength(stored.objectSize())
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete recording")
    public ResponseEntity<ApiResponse<Void>> deleteRecording(@PathVariable final String id) {
        recordingService.deleteRecording(id);
        return ResponseEntity.ok(ApiResponse.ok("Recording deleted successfully"));
    }

    private MediaType toMediaType(final String contentType) {
        try {
            return MediaType.parseMediaType(contentType);
        } catch (final Exception ex) {
            return MediaType.parseMediaType("video/webm");
        }
    }
}

