package com.meetspace.be.recording.dto;

import com.meetspace.be.recording.entity.Recording;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecordingResponse {
    private String id;
    private String meetingId;
    private String title;
    private String hostName;
    private String fileName;
    private String streamUrl;
    private String downloadUrl;
    private String fileSize;
    private long fileSizeBytes;
    private String duration;
    private int views;
    private Instant createdAt;

    public static RecordingResponse fromEntity(final Recording entity) {
        String formattedSize = formatFileSize(entity.getFileSizeBytes());
        return RecordingResponse.builder()
                .id(entity.getId())
                .meetingId(entity.getMeetingId())
                .title(entity.getTitle())
                .hostName(entity.getHostName())
                .fileName(entity.getFileName())
                .streamUrl("/api/v1/recordings/" + entity.getId() + "/stream")
                .downloadUrl("/api/v1/recordings/" + entity.getId() + "/download")
                .fileSize(formattedSize)
                .fileSizeBytes(entity.getFileSizeBytes())
                .duration(entity.getDuration() != null ? entity.getDuration() : "00:00")
                .views(entity.getViews())
                .createdAt(entity.getCreatedAt())
                .build();
    }

    private static String formatFileSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        int exp = (int) (Math.log(bytes) / Math.log(1024));
        char pre = "KMGTPE".charAt(exp - 1);
        return String.format("%.1f %sB", bytes / Math.pow(1024, exp), pre);
    }
}

