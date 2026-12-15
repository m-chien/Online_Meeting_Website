package com.meetspace.be.chat.service;

import com.meetspace.be.chat.dto.ChatMessageResponse;
import com.meetspace.be.chat.dto.SendMessagePayload;
import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.chat.repository.MessageRepository;
import com.meetspace.be.common.enums.MessageType;
import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private static final long MAX_ATTACHMENT_BYTES = 25L * 1024 * 1024; // 25 MB

    private final MeetingRepository meetingRepository;
    private final MessageRepository messageRepository;
    private final ParticipantRepository participantRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final Path chatUploadDir = Paths.get("uploads", "chat");

    private Meeting resolveMeeting(final String meetingId) {
        final String key = meetingId != null ? meetingId.trim() : "";
        return meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));
    }

    private MeetingParticipant resolveSenderParticipant(
            final Meeting meeting,
            final String participantId,
            final String authenticatedUserId,
            final String fallbackDisplayName
    ) {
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
                    .displayName(fallbackDisplayName != null && !fallbackDisplayName.isBlank() ? fallbackDisplayName : "Thành viên")
                    .role(ParticipantRole.PARTICIPANT)
                    .status(ParticipantStatus.JOINED)
                    .joinedAt(Instant.now())
                    .build();
            participant = participantRepository.save(participant);
        }

        if (participant.getMeeting() != null && !participant.getMeeting().getId().equals(meeting.getId())) {
            throw new BusinessException("INVALID_PARTICIPANT", "Participant does not belong to this meeting", HttpStatus.BAD_REQUEST);
        }

        if (participant.getStatus() != ParticipantStatus.JOINED) {
            throw new BusinessException("NOT_IN_MEETING", "Cannot send message while not actively in the meeting room", HttpStatus.FORBIDDEN);
        }

        if (authenticatedUserId != null && participant.getUser() != null) {
            if (!participant.getUser().getId().equals(authenticatedUserId)) {
                throw new BusinessException("IMPERSONATION_DENIED", "Cannot send message using another participant identity", HttpStatus.FORBIDDEN);
            }
        }

        return participant;
    }

    private void broadcastMessage(final Meeting meeting, final ChatMessageResponse response) {
        final String destination = "/topic/meetings/" + meeting.getId() + "/messages";
        log.debug("Broadcasting chat message to destination: {}", destination);
        messagingTemplate.convertAndSend(destination, response);

        if (meeting.getMeetingCode() != null && !meeting.getMeetingCode().equals(meeting.getId())) {
            messagingTemplate.convertAndSend("/topic/meetings/" + meeting.getMeetingCode() + "/messages", response);
        }
    }

    @Transactional
    public ChatMessageResponse processAndSendMessage(
            final String meetingId,
            final String participantId,
            final String authenticatedUserId,
            final SendMessagePayload payload
    ) {
        final Meeting meeting = resolveMeeting(meetingId);

        if (!meeting.isAllowChat()) {
            throw new BusinessException("CHAT_DISABLED", "In-meeting chat has been disabled by the host", HttpStatus.FORBIDDEN);
        }

        final MeetingParticipant participant = resolveSenderParticipant(meeting, participantId, authenticatedUserId, null);

        final MeetingMessage message = MeetingMessage.builder()
                .meeting(meeting)
                .sender(participant)
                .content(payload.getContent().trim())
                .messageType(payload.getMessageType() != null ? payload.getMessageType() : MessageType.TEXT)
                .sentAt(Instant.now())
                .build();

        final MeetingMessage saved = messageRepository.save(message);
        final ChatMessageResponse response = ChatMessageResponse.fromEntity(saved);
        broadcastMessage(meeting, response);
        return response;
    }

    @Transactional
    public ChatMessageResponse uploadAndSendAttachment(
            final String meetingId,
            final String participantId,
            final String authenticatedUserId,
            final String senderName,
            final String caption,
            final MultipartFile file
    ) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("EMPTY_FILE", "Vui lòng chọn tệp hợp lệ để tải lên.", HttpStatus.BAD_REQUEST);
        }
        if (file.getSize() > MAX_ATTACHMENT_BYTES) {
            throw new BusinessException("FILE_TOO_LARGE", "Kích thước tệp vượt quá giới hạn 25MB.", HttpStatus.PAYLOAD_TOO_LARGE);
        }

        final Meeting meeting = resolveMeeting(meetingId);
        if (!meeting.isAllowChat()) {
            throw new BusinessException("CHAT_DISABLED", "In-meeting chat has been disabled by the host", HttpStatus.FORBIDDEN);
        }

        final MeetingParticipant participant = resolveSenderParticipant(meeting, participantId, authenticatedUserId, senderName);

        if (!Files.exists(chatUploadDir)) {
            Files.createDirectories(chatUploadDir);
        }

        final String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "attachment";
        final String cleanName = Paths.get(rawName).getFileName().toString().replaceAll("[\\r\\n\"\\\\]", "_");
        final String extension = cleanName.contains(".")
                ? cleanName.substring(cleanName.lastIndexOf(".")).replaceAll("[^a-zA-Z0-9.]", "")
                : "";
        final String storedName = UUID.randomUUID() + extension;
        final Path targetPath = chatUploadDir.resolve(storedName);

        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        final String contentType = file.getContentType() != null && !file.getContentType().isBlank()
                ? file.getContentType()
                : "application/octet-stream";

        final String messageText = (caption != null && !caption.isBlank())
                ? caption.trim()
                : cleanName;

        final MeetingMessage message = MeetingMessage.builder()
                .meeting(meeting)
                .sender(participant)
                .content(messageText)
                .messageType(MessageType.FILE)
                .attachment(MeetingMessage.AttachmentMetadata.builder()
                        .fileName(cleanName)
                        .storedFileName(storedName)
                        .filePath(targetPath.toAbsolutePath().toString())
                        .contentType(contentType)
                        .fileSizeBytes(file.getSize())
                        .build())
                .sentAt(Instant.now())
                .build();

        final MeetingMessage saved = messageRepository.save(message);
        final ChatMessageResponse response = ChatMessageResponse.fromEntity(saved);
        broadcastMessage(meeting, response);
        log.info("Uploaded chat attachment '{}' ({} bytes) for meeting {}", cleanName, file.getSize(), meeting.getMeetingCode());
        return response;
    }

    @Transactional(readOnly = true)
    public MeetingMessage getAttachmentMessage(final String messageId) {
        final MeetingMessage message = messageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment", "id", messageId));
        if (message.getAttachment() == null || message.getAttachment().getFilePath() == null) {
            throw new ResourceNotFoundException("Attachment", "id", messageId);
        }
        return message;
    }

    @Transactional(readOnly = true)
    public Resource getAttachmentResource(final MeetingMessage message) {
        final File file = new File(message.getAttachment().getFilePath());
        if (!file.exists()) {
            throw new ResourceNotFoundException("Attachment file", "path", message.getAttachment().getFileName());
        }
        return new FileSystemResource(file);
    }

    @Transactional(readOnly = true)
    public Page<ChatMessageResponse> getMessageHistory(final String meetingId, final Pageable pageable) {
        final Meeting meeting = resolveMeeting(meetingId);
        return messageRepository.findByMeetingAndDeletedAtIsNullOrderBySentAtAsc(meeting, pageable)
                .map(ChatMessageResponse::fromEntity);
    }
}
