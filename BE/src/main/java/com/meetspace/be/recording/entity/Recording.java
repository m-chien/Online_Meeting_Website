package com.meetspace.be.recording.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "recordings")
public class Recording {

    @Id
    private String id;
    private String meetingId;
    private String title;
    private String hostName;
    private String fileName;
    private String filePath;
    private String contentType;
    private long fileSizeBytes;
    private String duration;
    private int views;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();
}

