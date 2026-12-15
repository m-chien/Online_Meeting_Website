package com.meetspace.be.poll.service;

import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.poll.dto.CreatePollRequest;
import com.meetspace.be.poll.dto.PollEvent;
import com.meetspace.be.poll.dto.PollResponse;
import com.meetspace.be.poll.dto.VotePollRequest;
import com.meetspace.be.poll.entity.MeetingPoll;
import com.meetspace.be.poll.repository.PollRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class PollService {

    private final PollRepository pollRepository;
    private final MeetingRepository meetingRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private Meeting resolveMeetingOptional(final String meetingId) {
        final String key = meetingId != null ? meetingId.trim() : "";
        return meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElse(null);
    }

    private String canonicalMeetingKey(final Meeting meeting, final String rawId) {
        return meeting != null ? meeting.getId() : (rawId != null ? rawId.trim() : "");
    }

    private void broadcastPollEvent(final Meeting meeting, final String rawMeetingId, final PollEvent event) {
        final Set<String> targets = new LinkedHashSet<>();
        if (meeting != null) {
            if (meeting.getId() != null) targets.add(meeting.getId());
            if (meeting.getMeetingCode() != null) targets.add(meeting.getMeetingCode());
        }
        if (rawMeetingId != null && !rawMeetingId.isBlank()) {
            targets.add(rawMeetingId.trim());
        }
        for (final String key : targets) {
            messagingTemplate.convertAndSend("/topic/meetings/" + key + "/polls", event);
        }
    }

    public List<PollResponse> listPolls(final String meetingId) {
        final Meeting meeting = resolveMeetingOptional(meetingId);
        final String key = canonicalMeetingKey(meeting, meetingId);
        return pollRepository.findByMeetingIdOrderByCreatedAtDesc(key).stream()
                .map(PollResponse::fromEntity)
                .toList();
    }

    public PollResponse createPoll(final String meetingId, final CreatePollRequest request) {
        final Meeting meeting = resolveMeetingOptional(meetingId);
        final String canonicalId = canonicalMeetingKey(meeting, meetingId);

        final List<String> cleanedOptions = request.getOptions().stream()
                .map(s -> s != null ? s.trim() : "")
                .filter(s -> !s.isBlank())
                .distinct()
                .toList();

        if (cleanedOptions.size() < 2) {
            throw new BusinessException("INVALID_POLL_OPTIONS", "Bình chọn cần ít nhất 2 lựa chọn khác nhau.", HttpStatus.BAD_REQUEST);
        }

        final List<MeetingPoll.PollOption> optionEntities = new ArrayList<>();
        for (int i = 0; i < cleanedOptions.size(); i++) {
            optionEntities.add(MeetingPoll.PollOption.builder()
                    .id("opt-" + (i + 1) + "-" + UUID.randomUUID().toString().substring(0, 6))
                    .text(cleanedOptions.get(i))
                    .voterIds(new LinkedHashSet<>())
                    .build());
        }

        final MeetingPoll poll = MeetingPoll.builder()
                .meetingId(canonicalId)
                .meetingCode(meeting != null ? meeting.getMeetingCode() : canonicalId)
                .question(request.getQuestion().trim())
                .options(optionEntities)
                .allowMultiple(request.isAllowMultiple())
                .closed(false)
                .createdById(request.getCreatedById() != null ? request.getCreatedById() : "host")
                .createdByName(request.getCreatedByName() != null && !request.getCreatedByName().isBlank()
                        ? request.getCreatedByName().trim()
                        : "Chủ phòng")
                .createdAt(Instant.now())
                .build();

        final MeetingPoll saved = pollRepository.save(poll);
        final PollResponse response = PollResponse.fromEntity(saved);
        broadcastPollEvent(meeting, meetingId, PollEvent.builder().type("CREATED").poll(response).build());
        log.info("Created live poll {} in meeting {}", saved.getId(), canonicalId);
        return response;
    }

    public synchronized PollResponse vote(final String meetingId, final String pollId, final VotePollRequest request) {
        final MeetingPoll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Poll", "id", pollId));

        if (poll.isClosed()) {
            throw new BusinessException("POLL_CLOSED", "Cuộc bình chọn này đã kết thúc.", HttpStatus.BAD_REQUEST);
        }

        final String voterId = request.getVoterId().trim();
        final Set<String> chosenIds = new LinkedHashSet<>(request.getOptionIds());

        if (!poll.isAllowMultiple() && chosenIds.size() > 1) {
            final String first = chosenIds.iterator().next();
            chosenIds.clear();
            chosenIds.add(first);
        }

        boolean matchedAny = false;
        for (final MeetingPoll.PollOption opt : poll.getOptions()) {
            if (opt.getVoterIds() == null) {
                opt.setVoterIds(new LinkedHashSet<>());
            }
            if (chosenIds.contains(opt.getId())) {
                matchedAny = true;
            }
        }
        if (!matchedAny) {
            throw new BusinessException("INVALID_OPTION", "Lựa chọn bình chọn không hợp lệ.", HttpStatus.BAD_REQUEST);
        }

        if (!poll.isAllowMultiple()) {
            for (final MeetingPoll.PollOption opt : poll.getOptions()) {
                opt.getVoterIds().remove(voterId);
                if (chosenIds.contains(opt.getId())) {
                    opt.getVoterIds().add(voterId);
                }
            }
        } else {
            for (final MeetingPoll.PollOption opt : poll.getOptions()) {
                if (chosenIds.contains(opt.getId())) {
                    if (opt.getVoterIds().contains(voterId)) {
                        opt.getVoterIds().remove(voterId);
                    } else {
                        opt.getVoterIds().add(voterId);
                    }
                }
            }
        }

        final MeetingPoll saved = pollRepository.save(poll);
        final PollResponse response = PollResponse.fromEntity(saved);
        final Meeting meeting = resolveMeetingOptional(meetingId);
        broadcastPollEvent(meeting, meetingId, PollEvent.builder().type("UPDATED").poll(response).build());
        return response;
    }

    public PollResponse closePoll(final String meetingId, final String pollId) {
        final MeetingPoll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Poll", "id", pollId));

        poll.setClosed(true);
        poll.setClosedAt(Instant.now());

        final MeetingPoll saved = pollRepository.save(poll);
        final PollResponse response = PollResponse.fromEntity(saved);
        final Meeting meeting = resolveMeetingOptional(meetingId);
        broadcastPollEvent(meeting, meetingId, PollEvent.builder().type("CLOSED").poll(response).build());
        return response;
    }
}
