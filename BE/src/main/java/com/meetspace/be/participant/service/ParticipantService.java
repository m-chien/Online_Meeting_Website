package com.meetspace.be.participant.service;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.security.principal.UserPrincipal;
import com.meetspace.be.livekit.dto.LiveKitConnectionDetails;
import com.meetspace.be.livekit.service.LiveKitService;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.dto.JoinMeetingRequest;
import com.meetspace.be.participant.dto.JoinMeetingResponse;
import com.meetspace.be.participant.dto.ParticipantResponse;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ParticipantService {

    private final MeetingRepository meetingRepository;
    private final ParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LiveKitService liveKitService;

    private Meeting findMeeting(final String meetingId) {
        final String key = meetingId != null ? meetingId.trim() : "";
        return meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));
    }

    @Transactional
    public JoinMeetingResponse joinMeeting(final String meetingId, final String optionalUserId, final JoinMeetingRequest request) {
        final Meeting meeting = findMeeting(meetingId);

        validateMeetingJoinable(meeting);
        validatePassword(meeting, request.getMeetingPassword());

        AppUser user = null;
        if (optionalUserId != null) {
            user = userRepository.findById(optionalUserId).orElse(null);
        }

        // Validate guest policy
        if (user == null && !meeting.isAllowGuest()) {
            throw new BusinessException("GUEST_NOT_ALLOWED", "This meeting does not permit guest participants. Please sign in.", HttpStatus.FORBIDDEN);
        }

        // Determine participant display name and role
        final boolean isHost = user != null && meeting.getHost() != null && meeting.getHost().getId().equals(user.getId());
        final ParticipantRole role = isHost ? ParticipantRole.HOST : ParticipantRole.PARTICIPANT;

        if (meeting.isLocked() && !isHost) {
            throw new BusinessException("ROOM_LOCKED", "Phòng họp đã bị chủ phòng khóa.", HttpStatus.FORBIDDEN);
        }

        String displayName = request.getDisplayName();
        if (displayName == null || displayName.isBlank()) {
            displayName = user != null ? user.getFullName() : "Guest User";
        }

        // Auto-open scheduled meeting ONLY once its scheduled start time has arrived (never early)
        if (meeting.getStatus() == MeetingStatus.SCHEDULED) {
            final Instant now = Instant.now();
            if (meeting.getScheduledStartAt() == null || !now.isBefore(meeting.getScheduledStartAt())) {
                meeting.setStatus(MeetingStatus.LIVE);
                if (meeting.getStartedAt() == null) {
                    meeting.setStartedAt(now);
                }
                meetingRepository.save(meeting);
            }
        }

        // Reuse same-name active row, or claim the initial createInstantMeeting Host placeholder once
        MeetingParticipant participant = null;
        final String resolvedDisplayName = displayName;
        if (user != null) {
            final String accountDefaultName = user.getFullName() != null ? user.getFullName() : "";
            final List<MeetingParticipant> existingList = participantRepository
                    .findAllByMeetingAndUserAndStatusOrderByJoinedAtDesc(meeting, user, ParticipantStatus.JOINED);
            final Optional<MeetingParticipant> existing = existingList.stream()
                    .filter(p -> p.getDisplayName().equalsIgnoreCase(resolvedDisplayName)
                            || (isHost && !accountDefaultName.isBlank() && p.getDisplayName().equalsIgnoreCase(accountDefaultName)))
                    .findFirst();
            if (existing.isPresent()) {
                participant = existing.get();
                if (!resolvedDisplayName.isBlank() && !resolvedDisplayName.equals(participant.getDisplayName())) {
                    participant.setDisplayName(resolvedDisplayName);
                    participant = participantRepository.save(participant);
                }
            }
        }

        if (participant == null) {
            final ParticipantStatus initialStatus = (!isHost && meeting.isWaitingRoomEnabled())
                    ? ParticipantStatus.WAITING
                    : ParticipantStatus.JOINED;

            participant = MeetingParticipant.builder()
                    .meeting(meeting)
                    .user(user)
                    .displayName(displayName)
                    .email(user != null ? user.getEmail() : null)
                    .role(role)
                    .status(initialStatus)
                    .joinedAt(Instant.now())
                    .build();

            participant = participantRepository.save(participant);
        }

        LiveKitConnectionDetails connectionDetails = null;
        // Only provision LiveKit connection token if participant has entered the room (JOINED)
        if (participant.getStatus() == ParticipantStatus.JOINED) {
            final String identity = user != null ? "user-" + user.getId() : "guest-" + participant.getId();
            try {
                connectionDetails = liveKitService.generateConnectionToken(
                        meeting.getId(),
                        identity,
                        participant.getDisplayName(),
                        participant.getRole()
                );
            } catch (final Exception ex) {
                log.warn("Could not generate LiveKit token: {}", ex.getMessage());
                connectionDetails = LiveKitConnectionDetails.builder()
                        .provider("LIVEKIT")
                        .serverUrl("NOT_CONFIGURED")
                        .roomName("meeting-" + meeting.getId())
                        .token(null)
                        .expiresAt(null)
                        .build();
            }
        }

        return JoinMeetingResponse.builder()
                .participant(ParticipantResponse.fromEntity(participant))
                .connection(connectionDetails)
                .build();
    }

    @Transactional
    public void leaveMeeting(final String meetingId, final String participantId, final String optionalUserId) {
        final Meeting meeting = findMeeting(meetingId);
        final MeetingParticipant participant = participantRepository.findById(participantId)
                .orElseThrow(() -> new ResourceNotFoundException("Participant", "id", participantId));

        if (!participant.getMeeting().getId().equals(meeting.getId())) {
            throw new BusinessException("INVALID_PARTICIPANT", "Participant does not belong to this meeting", HttpStatus.BAD_REQUEST);
        }

        participant.setStatus(ParticipantStatus.LEFT);
        participant.setLeftAt(Instant.now());
        participantRepository.save(participant);

        // If nobody remains in a LIVE meeting, automatically close the room so empty rooms never linger
        if (meeting.getStatus() == MeetingStatus.LIVE) {
            final long remainingActive =
                    participantRepository.countByMeetingAndStatus(meeting, ParticipantStatus.JOINED)
                    + participantRepository.countByMeetingAndStatus(meeting, ParticipantStatus.WAITING);
            if (remainingActive == 0) {
                meeting.setStatus(MeetingStatus.ENDED);
                meeting.setEndedAt(Instant.now());
                meetingRepository.save(meeting);
                log.info("Auto-closed empty meeting {} ({}) after last participant left.",
                        meeting.getTitle(), meeting.getMeetingCode());
            }
        }
    }

    @Transactional(readOnly = true)
    public List<ParticipantResponse> getMeetingParticipants(final String meetingId) {
        final Meeting meeting = findMeeting(meetingId);

        return participantRepository.findByMeeting(meeting).stream()
                .map(ParticipantResponse::fromEntity)
                .toList();
    }

    @Transactional
    public void removeParticipant(final String meetingId, final String participantId, final String currentUserId) {
        final Meeting meeting = findMeeting(meetingId);

        verifyHostOrCoHost(meeting, currentUserId);

        final MeetingParticipant target = participantRepository.findById(participantId)
                .orElseThrow(() -> new ResourceNotFoundException("Participant", "id", participantId));

        if (!target.getMeeting().getId().equals(meeting.getId())) {
            throw new BusinessException("INVALID_PARTICIPANT", "Participant does not belong to this meeting", HttpStatus.BAD_REQUEST);
        }

        if (target.getRole() == ParticipantRole.HOST) {
            throw new BusinessException("CANNOT_REMOVE_HOST", "Meeting Host cannot be removed from the room", HttpStatus.FORBIDDEN);
        }

        target.setStatus(ParticipantStatus.REMOVED);
        target.setLeftAt(Instant.now());
        participantRepository.save(target);
    }

    @Transactional
    public ParticipantResponse updateParticipantRole(final String meetingId, final String participantId, final ParticipantRole newRole, final String currentUserId) {
        final Meeting meeting = findMeeting(meetingId);

        // Only the main Host can promote or demote roles
        if (!meeting.getHost().getId().equals(currentUserId)) {
            throw new AccessDeniedException("Only the primary meeting host can alter participant roles");
        }

        final MeetingParticipant target = participantRepository.findById(participantId)
                .orElseThrow(() -> new ResourceNotFoundException("Participant", "id", participantId));

        if (newRole == ParticipantRole.HOST) {
            throw new BusinessException("INVALID_ROLE_CHANGE", "Primary Host cannot be reassigned via this endpoint", HttpStatus.BAD_REQUEST);
        }

        target.setRole(newRole);
        final MeetingParticipant saved = participantRepository.save(target);
        return ParticipantResponse.fromEntity(saved);
    }

    @Transactional
    public ParticipantResponse admitParticipant(final String meetingId, final String participantId, final String currentUserId) {
        final Meeting meeting = findMeeting(meetingId);

        verifyHostOrCoHost(meeting, currentUserId);

        final MeetingParticipant target = participantRepository.findById(participantId)
                .orElseThrow(() -> new ResourceNotFoundException("Participant", "id", participantId));

        if (target.getStatus() == ParticipantStatus.WAITING) {
            target.setStatus(ParticipantStatus.JOINED);
            target.setJoinedAt(Instant.now());
            final MeetingParticipant saved = participantRepository.save(target);
            return ParticipantResponse.fromEntity(saved);
        }

        return ParticipantResponse.fromEntity(target);
    }

    private void validateMeetingJoinable(final Meeting meeting) {
        final Instant now = Instant.now();
        if (meeting.getStatus() == MeetingStatus.CANCELLED) {
            throw new BusinessException("MEETING_CANCELLED", "This meeting has been cancelled by the host", HttpStatus.BAD_REQUEST);
        }
        if (meeting.getStatus() == MeetingStatus.ENDED) {
            throw new BusinessException("MEETING_ENDED", "This conference call has already concluded", HttpStatus.BAD_REQUEST);
        }
        if (meeting.getScheduledEndAt() != null && !now.isBefore(meeting.getScheduledEndAt())) {
            meeting.setStatus(MeetingStatus.ENDED);
            if (meeting.getEndedAt() == null) {
                meeting.setEndedAt(meeting.getScheduledEndAt());
            }
            meetingRepository.save(meeting);
            throw new BusinessException("MEETING_ENDED", "Cuộc họp đã hết thời gian đặt lịch và tự động đóng.", HttpStatus.BAD_REQUEST);
        }
        if (meeting.getStatus() == MeetingStatus.SCHEDULED
                && meeting.getScheduledStartAt() != null
                && now.isBefore(meeting.getScheduledStartAt())) {
            throw new BusinessException(
                    "MEETING_NOT_STARTED",
                    "Phòng họp chưa tới giờ mở. Phòng sẽ tự động mở lúc " + meeting.getScheduledStartAt(),
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    private void validatePassword(final Meeting meeting, final String rawPassword) {
        if (meeting.getPasswordHash() != null && !meeting.getPasswordHash().isBlank()) {
            if (rawPassword == null || !passwordEncoder.matches(rawPassword, meeting.getPasswordHash())) {
                throw new BusinessException("INVALID_MEETING_PASSWORD", "Meeting password is required or incorrect", HttpStatus.UNAUTHORIZED);
            }
        }
    }

    private void verifyHostOrCoHost(final Meeting meeting, final String userId) {
        if (meeting.getHost().getId().equals(userId)) {
            return;
        }

        final UserPrincipal user = SecurityUtils.getCurrentUserPrincipal().orElse(null);
        if (user != null) {
            final List<MeetingParticipant> participants = participantRepository.findByMeeting(meeting);
            final boolean isCoHost = participants.stream()
                    .anyMatch(p -> p.getUser() != null && p.getUser().getId().equals(userId) && p.getRole() == ParticipantRole.CO_HOST);
            if (isCoHost) {
                return;
            }
        }

        throw new AccessDeniedException("Only the Host or Co-host can perform this management action");
    }
}
