package com.meetspace.be.admin.dto;

import com.meetspace.be.recording.entity.Recording;

import java.time.Instant;

public record AdminRecordingResponse(
        String id,
        String meetingId,
        String title,
        String hostName,
        String contentType,
        long fileSizeBytes,
        String duration,
        int views,
        Instant createdAt
) {
    public static AdminRecordingResponse fromEntity(final Recording recording) {
        return new AdminRecordingResponse(
                recording.getId(),
                recording.getMeetingId(),
                recording.getTitle(),
                recording.getHostName(),
                recording.getContentType(),
                recording.getFileSizeBytes(),
                recording.getDuration(),
                recording.getViews(),
                recording.getCreatedAt()
        );
    }
}
