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

        return ChatMessageResponse.builder()
                .id(message.getId())
                .meetingId(message.getMeeting() != null ? message.getMeeting().getId() : null)
                .sender(senderSummary)
                .content(message.getContent())
                .messageType(message.getMessageType())
                .sentAt(message.getSentAt())
                .build();
    }
}
