package com.meetspace.be.chat.service;

import com.meetspace.be.chat.dto.ChatMessageResponse;
import com.meetspace.be.chat.dto.SendMessagePayload;
import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.chat.repository.MessageRepository;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final MeetingRepository meetingRepository;
    private final MessageRepository messageRepository;
    private final ParticipantRepository participantRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public ChatMessageResponse processAndSendMessage(
            final String meetingId,
            final String participantId,
            final String authenticatedUserId,
            final SendMessagePayload payload
    ) {
        final String key = meetingId != null ? meetingId.trim() : "";
        final Meeting meeting = meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));

        if (!meeting.isAllowChat()) {
            throw new BusinessException("CHAT_DISABLED", "In-meeting chat has been disabled by the host", HttpStatus.FORBIDDEN);
        }

        MeetingParticipant participant = null;
        if (participantId != null && !participantId.isBlank()) {
            participant = participantRepository.findById(participantId).orElse(null);
        }

        if (participant == null && authenticatedUserId != null) {
            participant = participantRepository.findByMeeting(meeting).stream()
                    .filter(p -> p.getUser() != null && p.getUser().getId().equals(authenticatedUserId))
                    .findFirst()
                    .orElse(null);
        }

        if (participant == null) {
            participant = participantRepository.findByMeeting(meeting).stream().findFirst().orElse(null);
        }

        if (participant == null) {
            participant = MeetingParticipant.builder()
                    .meeting(meeting)
                    .displayName("Participant")
                    .role(com.meetspace.be.common.enums.ParticipantRole.PARTICIPANT)
                    .status(ParticipantStatus.JOINED)
                    .joinedAt(Instant.now())
                    .build();
            participant = participantRepository.save(participant);
        }

        if (participant.getMeeting() != null && !participant.getMeeting().getId().equals(meeting.getId())) {
            throw new BusinessException("INVALID_PARTICIPANT", "Participant does not belong to this meeting", HttpStatus.BAD_REQUEST);
        }

        // Verify participant is actively joined (not LEFT or REMOVED)
        if (participant.getStatus() != ParticipantStatus.JOINED) {
            throw new BusinessException("NOT_IN_MEETING", "Cannot send message while not actively in the meeting room", HttpStatus.FORBIDDEN);
        }

        // Security check: if sender is authenticated, verify participant belongs to this user
        if (authenticatedUserId != null && participant.getUser() != null) {
            if (!participant.getUser().getId().equals(authenticatedUserId)) {
                throw new BusinessException("IMPERSONATION_DENIED", "Cannot send message using another participant identity", HttpStatus.FORBIDDEN);
            }
        }

        final MeetingMessage message = MeetingMessage.builder()
                .meeting(meeting)
                .sender(participant)
                .content(payload.getContent().trim())
                .messageType(payload.getMessageType() != null ? payload.getMessageType() : com.meetspace.be.common.enums.MessageType.TEXT)
                .sentAt(Instant.now())
                .build();

        // 1. Persist to MongoDB
        final MeetingMessage saved = messageRepository.save(message);
        final ChatMessageResponse response = ChatMessageResponse.fromEntity(saved);

        // 2. Broadcast via WebSocket STOMP topic
        final String destination = "/topic/meetings/" + meeting.getId() + "/messages";
        log.debug("Broadcasting chat message to destination: {}", destination);
        messagingTemplate.convertAndSend(destination, response);

        if (meeting.getMeetingCode() != null && !meeting.getMeetingCode().equals(meeting.getId())) {
            messagingTemplate.convertAndSend("/topic/meetings/" + meeting.getMeetingCode() + "/messages", response);
        }

        return response;
    }

    @Transactional(readOnly = true)
    public Page<ChatMessageResponse> getMessageHistory(final String meetingId, final Pageable pageable) {
        final String key = meetingId != null ? meetingId.trim() : "";
        final Meeting meeting = meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));

        return messageRepository.findByMeetingAndDeletedAtIsNullOrderBySentAtAsc(meeting, pageable)
                .map(ChatMessageResponse::fromEntity);
    }
}
