package com.meetspace.be.chat.entity;

import com.meetspace.be.common.enums.MessageType;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.participant.entity.MeetingParticipant;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "meeting_messages")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingMessage {

    @Id
    private String id;

    @DBRef
    private Meeting meeting;

    @DBRef
    private MeetingParticipant sender;

    private String content;

    @Builder.Default
    private MessageType messageType = MessageType.TEXT;

    private AttachmentMetadata attachment;

    @Indexed
    @CreatedDate
    @Builder.Default
    private Instant sentAt = Instant.now();

    private Instant editedAt;

    private Instant deletedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttachmentMetadata {
        private String fileName;
        private String storedFileName;
        private String filePath;
        private String contentType;
        private long fileSizeBytes;
    }
}
