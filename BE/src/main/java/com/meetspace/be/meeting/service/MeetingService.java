package com.meetspace.be.meeting.service;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.MeetingType;
import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.common.util.CodeGenerator;
import com.meetspace.be.meeting.dto.CreateInstantMeetingRequest;
import com.meetspace.be.meeting.dto.CreateScheduledMeetingRequest;
import com.meetspace.be.meeting.dto.MeetingResponse;
import com.meetspace.be.meeting.dto.UpdateMeetingRequest;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final ParticipantRepository participantRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public MeetingResponse createInstantMeeting(final String hostId, final CreateInstantMeetingRequest request) {
        final AppUser host = userRepository.findById(hostId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", hostId));

        final String meetingCode = generateUniqueMeetingCode();
        final Instant now = Instant.now();

        final Meeting meeting = Meeting.builder()
                .meetingCode(meetingCode)
                .title(request.getTitle() != null && !request.getTitle().isBlank() ? request.getTitle() : "Instant Sync")
                .meetingType(MeetingType.INSTANT)
                .status(MeetingStatus.LIVE)
                .startedAt(now)
                .host(host)
                .allowGuest(Boolean.TRUE.equals(request.getAllowGuest()))
                .allowChat(Boolean.TRUE.equals(request.getAllowChat()))
                .allowScreenShare(Boolean.TRUE.equals(request.getAllowScreenShare()))
                .waitingRoomEnabled(Boolean.TRUE.equals(request.getWaitingRoomEnabled()))
                .build();

        final Meeting savedMeeting = meetingRepository.save(meeting);

        // Automatically add Host as participant
        final MeetingParticipant hostParticipant = MeetingParticipant.builder()
                .meeting(savedMeeting)
                .user(host)
                .displayName(host.getFullName())
                .email(host.getEmail())
                .role(ParticipantRole.HOST)
                .status(ParticipantStatus.JOINED)
                .joinedAt(now)
                .build();

        participantRepository.save(hostParticipant);

        return MeetingResponse.fromEntity(savedMeeting);
    }

    @Transactional
    public MeetingResponse createScheduledMeeting(final String hostId, final CreateScheduledMeetingRequest request) {
        final AppUser host = userRepository.findById(hostId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", hostId));

        if (request.getScheduledStartAt().isBefore(Instant.now().minus(1, ChronoUnit.MINUTES))) {
            throw new BusinessException("INVALID_SCHEDULE_DATE", "Thời gian bắt đầu cuộc họp phải từ thời điểm hiện tại trở đi", HttpStatus.BAD_REQUEST);
        }

        if (request.getScheduledEndAt().isBefore(request.getScheduledStartAt()) ||
            request.getScheduledEndAt().equals(request.getScheduledStartAt())) {
            throw new BusinessException("INVALID_SCHEDULE", "Scheduled end time must be after scheduled start time", HttpStatus.BAD_REQUEST);
        }

        final String meetingCode = generateUniqueMeetingCode();

        final Meeting meeting = Meeting.builder()
                .meetingCode(meetingCode)
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .meetingType(MeetingType.SCHEDULED)
                .status(MeetingStatus.SCHEDULED)
                .scheduledStartAt(request.getScheduledStartAt())
                .scheduledEndAt(request.getScheduledEndAt())
                .visibility(request.getVisibility())
                .waitingRoomEnabled(Boolean.TRUE.equals(request.getWaitingRoomEnabled()))
                .allowGuest(Boolean.TRUE.equals(request.getAllowGuest()))
                .allowChat(Boolean.TRUE.equals(request.getAllowChat()))
                .allowScreenShare(Boolean.TRUE.equals(request.getAllowScreenShare()))
                .allowRecording(Boolean.TRUE.equals(request.getAllowRecording()))
                .host(host)
                .build();

        if (request.getMeetingPassword() != null && !request.getMeetingPassword().isBlank()) {
            meeting.setPasswordHash(passwordEncoder.encode(request.getMeetingPassword()));
        }

        final Meeting savedMeeting = meetingRepository.save(meeting);
        return MeetingResponse.fromEntity(savedMeeting);
    }

    @Transactional(readOnly = true)
    public MeetingResponse getMeetingById(final String meetingId) {
        final String key = meetingId != null ? meetingId.trim() : "";
        final Meeting meeting = meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));
        return MeetingResponse.fromEntity(meeting);
    }

    @Transactional(readOnly = true)
    public MeetingResponse getMeetingByCode(final String code) {
        final String key = code != null ? code.trim() : "";
        final Meeting meeting = meetingRepository.findByMeetingCode(key)
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "code", code));
        return MeetingResponse.fromEntity(meeting);
    }

    @Transactional
    public MeetingResponse updateMeeting(final String meetingId, final String userId, final UpdateMeetingRequest request) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        verifyHostPermission(meeting, userId);

        if (meeting.getStatus() == MeetingStatus.ENDED || meeting.getStatus() == MeetingStatus.CANCELLED) {
            throw new BusinessException("INVALID_STATUS", "Cannot update a meeting that has already ended or been cancelled", HttpStatus.BAD_REQUEST);
        }

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            meeting.setTitle(request.getTitle().trim());
        }
        if (request.getDescription() != null) {
            meeting.setDescription(request.getDescription().trim());
        }
        if (request.getScheduledStartAt() != null) {
            meeting.setScheduledStartAt(request.getScheduledStartAt());
        }
        if (request.getScheduledEndAt() != null) {
            meeting.setScheduledEndAt(request.getScheduledEndAt());
        }
        if (meeting.getScheduledStartAt() != null && meeting.getScheduledEndAt() != null) {
            if (meeting.getScheduledEndAt().isBefore(meeting.getScheduledStartAt())) {
                throw new BusinessException("INVALID_SCHEDULE", "Scheduled end time must be after scheduled start time", HttpStatus.BAD_REQUEST);
            }
        }
        if (request.getMeetingPassword() != null) {
            if (request.getMeetingPassword().isBlank()) {
                meeting.setPasswordHash(null);
            } else {
                meeting.setPasswordHash(passwordEncoder.encode(request.getMeetingPassword()));
            }
        }
        if (request.getVisibility() != null) {
            meeting.setVisibility(request.getVisibility());
        }
        if (request.getWaitingRoomEnabled() != null) {
            meeting.setWaitingRoomEnabled(request.getWaitingRoomEnabled());
        }
        if (request.getAllowGuest() != null) {
            meeting.setAllowGuest(request.getAllowGuest());
        }
        if (request.getAllowChat() != null) {
            meeting.setAllowChat(request.getAllowChat());
        }
        if (request.getAllowScreenShare() != null) {
            meeting.setAllowScreenShare(request.getAllowScreenShare());
        }
        if (request.getAllowRecording() != null) {
            meeting.setAllowRecording(request.getAllowRecording());
        }

        final Meeting updated = meetingRepository.save(meeting);
        return MeetingResponse.fromEntity(updated);
    }

    @Transactional
    public MeetingResponse startMeeting(final String meetingId, final String userId) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        verifyHostPermission(meeting, userId);

        if (meeting.getStatus() == MeetingStatus.LIVE) {
            return MeetingResponse.fromEntity(meeting);
        }
        if (meeting.getStatus() == MeetingStatus.ENDED || meeting.getStatus() == MeetingStatus.CANCELLED) {
            throw new BusinessException("INVALID_STATUS", "Cannot start a meeting that has ended or been cancelled", HttpStatus.BAD_REQUEST);
        }

        meeting.setStatus(MeetingStatus.LIVE);
        meeting.setStartedAt(Instant.now());
        final Meeting saved = meetingRepository.save(meeting);

        return MeetingResponse.fromEntity(saved);
    }

    @Transactional
    public MeetingResponse endMeeting(final String meetingId, final String userId) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        verifyHostPermission(meeting, userId);

        if (meeting.getStatus() == MeetingStatus.SCHEDULED) {
            throw new BusinessException("INVALID_STATUS", "Cannot end a meeting that has not started yet", HttpStatus.BAD_REQUEST);
        }
        if (meeting.getStatus() == MeetingStatus.ENDED) {
            return MeetingResponse.fromEntity(meeting);
        }

        meeting.setStatus(MeetingStatus.ENDED);
        meeting.setEndedAt(Instant.now());

        // Update active participants to LEFT
        participantRepository.findByMeetingAndStatus(meeting, ParticipantStatus.JOINED).forEach(p -> {
            p.setStatus(ParticipantStatus.LEFT);
            p.setLeftAt(Instant.now());
            participantRepository.save(p);
        });

        final Meeting saved = meetingRepository.save(meeting);
        return MeetingResponse.fromEntity(saved);
    }

    @Transactional
    public MeetingResponse cancelMeeting(final String meetingId, final String userId) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        verifyHostPermission(meeting, userId);

        if (meeting.getStatus() == MeetingStatus.ENDED) {
            throw new BusinessException("INVALID_STATUS", "Cannot cancel an already completed meeting", HttpStatus.BAD_REQUEST);
        }

        meeting.setStatus(MeetingStatus.CANCELLED);
        final Meeting saved = meetingRepository.save(meeting);
        return MeetingResponse.fromEntity(saved);
    }

    @Transactional
    public MeetingResponse updateRoomLock(final String meetingId, final String userId, final boolean locked) {
        final String key = meetingId != null ? meetingId.trim() : "";
        final Meeting meeting = meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        verifyHostPermission(meeting, userId);

        meeting.setLocked(locked);
        final Meeting saved = meetingRepository.save(meeting);
        return MeetingResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public Page<MeetingResponse> listMeetings(final MeetingStatus status, final String keyword, final Pageable pageable) {
        if (status != null && keyword != null && !keyword.isBlank()) {
            return meetingRepository.findByStatusAndKeyword(status, keyword.trim(), pageable).map(MeetingResponse::fromEntity);
        } else if (status != null) {
            return meetingRepository.findByStatus(status, pageable).map(MeetingResponse::fromEntity);
        } else if (keyword != null && !keyword.isBlank()) {
            return meetingRepository.findByKeyword(keyword.trim(), pageable).map(MeetingResponse::fromEntity);
        }
        return meetingRepository.findAll(pageable).map(MeetingResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<MeetingResponse> getUserMeetingHistory(final String userId, final Pageable pageable) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        return meetingRepository.findByHostAndStatusIn(user, List.of(MeetingStatus.ENDED, MeetingStatus.CANCELLED), pageable)
                .map(MeetingResponse::fromEntity);
    }

    private void verifyHostPermission(final Meeting meeting, final String userId) {
        if (!meeting.getHost().getId().equals(userId)) {
            throw new AccessDeniedException("Only the meeting host is permitted to perform this action");
        }
    }

    private String generateUniqueMeetingCode() {
        String code;
        int attempts = 0;
        do {
            code = CodeGenerator.generateMeetingCode();
            attempts++;
            if (attempts > 10) {
                code = "msp-" + System.currentTimeMillis();
                break;
            }
        } while (meetingRepository.existsByMeetingCode(code));
        return code;
    }
}
