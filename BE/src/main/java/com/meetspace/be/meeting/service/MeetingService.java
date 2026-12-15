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
import com.meetspace.be.webrtc.controller.WebRTCWebSocketController;
import com.meetspace.be.webrtc.dto.WebRTCSignalMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final ParticipantRepository participantRepository;
    private final PasswordEncoder passwordEncoder;
    private final WebRTCWebSocketController webRTCWebSocketController;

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

    @Transactional
    public MeetingResponse getMeetingById(final String meetingId) {
        final String key = meetingId != null ? meetingId.trim() : "";
        final Meeting meeting = meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));
        reconcileMeetingLifecycle(meeting, Instant.now());
        return toResponse(meeting);
    }

    @Transactional
    public MeetingResponse getMeetingByCode(final String code) {
        final String key = code != null ? code.trim() : "";
        final Meeting meeting = meetingRepository.findByMeetingCode(key)
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "code", code));
        reconcileMeetingLifecycle(meeting, Instant.now());
        return toResponse(meeting);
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
        final String key = meetingId != null ? meetingId.trim() : "";
        final Meeting meeting = meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        verifyHostPermission(meeting, userId);

        if (meeting.getStatus() == MeetingStatus.ENDED) {
            return toResponse(meeting);
        }

        closeMeetingAndNotify(meeting, Instant.now(), "Chủ phòng đã kết thúc cuộc họp");
        return toResponse(meeting);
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

    /**
     * Periodically called by MeetingLifecycleScheduler every 10s:
     * - Opens SCHEDULED rooms once scheduledStartAt arrives.
     * - Closes LIVE/SCHEDULED rooms once scheduledEndAt passes and kicks connected clients out.
     */
    @Transactional
    public void reconcileAllScheduledAndLiveMeetings() {
        final Instant now = Instant.now();
        final List<Meeting> activeOrScheduled = meetingRepository.findByStatusIn(
                List.of(MeetingStatus.SCHEDULED, MeetingStatus.LIVE)
        );
        for (final Meeting meeting : activeOrScheduled) {
            reconcileMeetingLifecycle(meeting, now);
        }
    }

    public boolean reconcileMeetingLifecycle(final Meeting meeting, final Instant now) {
        if (meeting == null) {
            return false;
        }
        if (meeting.getStatus() == MeetingStatus.SCHEDULED) {
            if (meeting.getScheduledEndAt() != null && !now.isBefore(meeting.getScheduledEndAt())) {
                closeMeetingAndNotify(meeting, meeting.getScheduledEndAt(), "Hết thời gian cuộc họp đã đặt lịch");
                return true;
            }
            if (meeting.getScheduledStartAt() != null && !now.isBefore(meeting.getScheduledStartAt())) {
                meeting.setStatus(MeetingStatus.LIVE);
                if (meeting.getStartedAt() == null) {
                    meeting.setStartedAt(now);
                }
                meetingRepository.save(meeting);
                log.info("Auto-opened scheduled meeting {} ({})", meeting.getTitle(), meeting.getMeetingCode());
                return true;
            }
        } else if (meeting.getStatus() == MeetingStatus.LIVE) {
            if (meeting.getScheduledEndAt() != null && !now.isBefore(meeting.getScheduledEndAt())) {
                closeMeetingAndNotify(meeting, now, "Cuộc họp đã tự động đóng do hết thời gian đặt lịch");
                log.info("Auto-closed scheduled meeting {} ({}) at end time", meeting.getTitle(), meeting.getMeetingCode());
                return true;
            }
            // Auto-close ghost empty LIVE rooms after a brief 45s join grace window
            final Instant startRef = meeting.getStartedAt() != null ? meeting.getStartedAt() : meeting.getCreatedAt();
            if (startRef != null && now.isAfter(startRef.plusSeconds(45))) {
                final long remainingActive =
                        participantRepository.countByMeetingAndStatus(meeting, ParticipantStatus.JOINED)
                        + participantRepository.countByMeetingAndStatus(meeting, ParticipantStatus.WAITING);
                if (remainingActive == 0) {
                    closeMeetingAndNotify(meeting, now, "Phòng họp tự động đóng do không còn thành viên nào");
                    log.info("Auto-closed empty live meeting {} ({})", meeting.getTitle(), meeting.getMeetingCode());
                    return true;
                }
            }
        }
        return false;
    }

    private void closeMeetingAndNotify(final Meeting meeting, final Instant endedAt, final String reason) {
        meeting.setStatus(MeetingStatus.ENDED);
        meeting.setEndedAt(endedAt);
        meetingRepository.save(meeting);

        final Instant now = Instant.now();
        participantRepository.findByMeetingAndStatus(meeting, ParticipantStatus.JOINED).forEach(p -> {
            p.setStatus(ParticipantStatus.LEFT);
            p.setLeftAt(now);
            participantRepository.save(p);
        });
        participantRepository.findByMeetingAndStatus(meeting, ParticipantStatus.WAITING).forEach(p -> {
            p.setStatus(ParticipantStatus.LEFT);
            p.setLeftAt(now);
            participantRepository.save(p);
        });

        final WebRTCSignalMessage endSignal = WebRTCSignalMessage.builder()
                .type("room-ended")
                .senderId("system")
                .senderName(reason)
                .build();
        webRTCWebSocketController.broadcastSystemSignal(meeting.getId(), endSignal);
        if (meeting.getMeetingCode() != null && !meeting.getMeetingCode().equals(meeting.getId())) {
            webRTCWebSocketController.broadcastSystemSignal(meeting.getMeetingCode(), endSignal);
        }
    }

    @Transactional
    public Page<MeetingResponse> listMeetings(
            final String scope,
            final String optionalUserId,
            final MeetingStatus status,
            final String keyword,
            final Pageable pageable
    ) {
        final Instant now = Instant.now();

        if ("mine24h".equalsIgnoreCase(scope) || "mine".equalsIgnoreCase(scope)) {
            if (optionalUserId == null || optionalUserId.isBlank()) {
                return Page.empty(pageable);
            }
            final AppUser user = userRepository.findById(optionalUserId).orElse(null);
            if (user == null) {
                return Page.empty(pageable);
            }

            final List<Meeting> userMeetings = findUserRelatedMeetings(user);
            final Instant windowEnd = now.plus(24, ChronoUnit.HOURS);
            final Instant pastTolerance = now.minus(10, ChronoUnit.MINUTES);
            final String q = keyword != null ? keyword.trim().toLowerCase() : "";

            final List<Meeting> filtered = new ArrayList<>();
            for (final Meeting m : userMeetings) {
                reconcileMeetingLifecycle(m, now);

                if (!q.isEmpty()) {
                    final String title = m.getTitle() != null ? m.getTitle().toLowerCase() : "";
                    final String code = m.getMeetingCode() != null ? m.getMeetingCode().toLowerCase() : "";
                    if (!title.contains(q) && !code.contains(q)) {
                        continue;
                    }
                }
                if (status != null && m.getStatus() != status) {
                    continue;
                }

                if ("mine24h".equalsIgnoreCase(scope)) {
                    if (m.getStatus() == MeetingStatus.ENDED || m.getStatus() == MeetingStatus.CANCELLED) {
                        continue;
                    }
                    if (m.getStatus() == MeetingStatus.SCHEDULED) {
                        final Instant startAt = m.getScheduledStartAt();
                        if (startAt == null || startAt.isBefore(pastTolerance) || startAt.isAfter(windowEnd)) {
                            continue;
                        }
                    }
                }
                filtered.add(m);
            }

            filtered.sort(Comparator
                    .comparingInt((Meeting m) -> m.getStatus() == MeetingStatus.LIVE ? 0 : m.getStatus() == MeetingStatus.SCHEDULED ? 1 : 2)
                    .thenComparing(m -> {
                        if (m.getStatus() == MeetingStatus.SCHEDULED && m.getScheduledStartAt() != null) {
                            return m.getScheduledStartAt();
                        }
                        if (m.getStartedAt() != null) return m.getStartedAt();
                        return m.getCreatedAt() != null ? m.getCreatedAt() : Instant.EPOCH;
                    }));

            return toPageResponse(filtered, pageable);
        }

        final Page<Meeting> rawPage;
        if (status != null && keyword != null && !keyword.isBlank()) {
            rawPage = meetingRepository.findByStatusAndKeyword(status, keyword.trim(), pageable);
        } else if (status != null) {
            rawPage = meetingRepository.findByStatus(status, pageable);
        } else if (keyword != null && !keyword.isBlank()) {
            rawPage = meetingRepository.findByKeyword(keyword.trim(), pageable);
        } else {
            rawPage = meetingRepository.findAll(pageable);
        }

        rawPage.getContent().forEach(m -> reconcileMeetingLifecycle(m, now));
        return rawPage.map(this::toResponse);
    }

    @Transactional
    public Page<MeetingResponse> getUserMeetingHistory(final String userId, final Pageable pageable) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        final Instant now = Instant.now();
        final List<Meeting> userMeetings = findUserRelatedMeetings(user);
        final List<Meeting> pastMeetings = new ArrayList<>();
        for (final Meeting m : userMeetings) {
            reconcileMeetingLifecycle(m, now);
            if (m.getStatus() == MeetingStatus.ENDED || m.getStatus() == MeetingStatus.CANCELLED) {
                pastMeetings.add(m);
            }
        }

        pastMeetings.sort(Comparator.comparing((Meeting m) -> {
            if (m.getEndedAt() != null) return m.getEndedAt();
            if (m.getStartedAt() != null) return m.getStartedAt();
            if (m.getScheduledEndAt() != null) return m.getScheduledEndAt();
            return m.getCreatedAt() != null ? m.getCreatedAt() : Instant.EPOCH;
        }).reversed());

        return toPageResponse(pastMeetings, pageable);
    }

    private List<Meeting> findUserRelatedMeetings(final AppUser user) {
        final Map<String, Meeting> map = new LinkedHashMap<>();
        for (final Meeting m : meetingRepository.findByHost(user)) {
            if (m != null && m.getId() != null) {
                map.put(m.getId(), m);
            }
        }
        for (final MeetingParticipant p : participantRepository.findByUser(user)) {
            if (p != null && p.getMeeting() != null && p.getMeeting().getId() != null) {
                map.putIfAbsent(p.getMeeting().getId(), p.getMeeting());
            }
        }
        return new ArrayList<>(map.values());
    }

    private Page<MeetingResponse> toPageResponse(final List<Meeting> list, final Pageable pageable) {
        final int start = (int) pageable.getOffset();
        if (start >= list.size()) {
            return new PageImpl<>(List.of(), pageable, list.size());
        }
        final int end = Math.min(start + pageable.getPageSize(), list.size());
        final List<MeetingResponse> pageContent = list.subList(start, end).stream()
                .map(this::toResponse)
                .toList();
        return new PageImpl<>(pageContent, pageable, list.size());
    }

    private MeetingResponse toResponse(final Meeting meeting) {
        final int count = meeting.getStatus() == MeetingStatus.LIVE
                ? (int) participantRepository.countByMeetingAndStatus(meeting, ParticipantStatus.JOINED)
                : (int) participantRepository.countByMeeting(meeting);
        return MeetingResponse.fromEntity(meeting, count);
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
