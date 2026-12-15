package com.meetspace.be.chat.dto;

import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.common.enums.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageResponse {

    private String id;
    private String meetingId;
    private SenderSummary sender;
    private String content;
    private MessageType messageType;
    private AttachmentSummary attachment;
    private Instant sentAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SenderSummary {
        private String participantId;
        private String displayName;
        private String avatarUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttachmentSummary {
        private String id;
        private String name;
        private String size;
        private long sizeBytes;
        private String contentType;
        private String url;
        private boolean image;
    }

    private static String formatFileSize(final long bytes) {
        if (bytes < 1024) return bytes + " B";
        final double kb = bytes / 1024.0;
        if (kb < 1024) return String.format("%.1f KB", kb);
        final double mb = kb / 1024.0;
        return String.format("%.1f MB", mb);
    }

    public static ChatMessageResponse fromEntity(final MeetingMessage message) {
        if (message == null) {
            return null;
        }
        SenderSummary senderSummary = null;
        if (message.getSender() != null) {
            String avatar = null;
            if (message.getSender().getUser() != null) {
                avatar = message.getSender().getUser().getAvatarUrl();
            }
            senderSummary = SenderSummary.builder()
                    .participantId(message.getSender().getId())
                    .displayName(message.getSender().getDisplayName())
                    .avatarUrl(avatar)
                    .build();
        }

        AttachmentSummary attachmentSummary = null;
        if (message.getAttachment() != null) {
            final MeetingMessage.AttachmentMetadata meta = message.getAttachment();
            final String ct = meta.getContentType() != null ? meta.getContentType() : "application/octet-stream";
            attachmentSummary = AttachmentSummary.builder()
                    .id(message.getId())
                    .name(meta.getFileName())
                    .size(formatFileSize(meta.getFileSizeBytes()))
                    .sizeBytes(meta.getFileSizeBytes())
                    .contentType(ct)
                    .url("/api/v1/meetings/attachments/" + message.getId())
                    .image(ct.startsWith("image/"))
                    .build();
        }

        return ChatMessageResponse.builder()
                .id(message.getId())
                .meetingId(message.getMeeting() != null ? message.getMeeting().getId() : null)
                .sender(senderSummary)
                .content(message.getContent())
                .messageType(message.getMessageType())
                .attachment(attachmentSummary)
                .sentAt(message.getSentAt())
                .build();
    }
}
