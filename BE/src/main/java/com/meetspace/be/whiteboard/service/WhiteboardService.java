package com.meetspace.be.whiteboard.service;

import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.whiteboard.dto.WhiteboardElement;
import com.meetspace.be.whiteboard.dto.WhiteboardEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Slf4j
@Service
@RequiredArgsConstructor
public class WhiteboardService {

    private static final int MAX_ELEMENTS_PER_ROOM = 1000;

    private final MeetingRepository meetingRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final Map<String, CopyOnWriteArrayList<WhiteboardElement>> roomBoards = new ConcurrentHashMap<>();

    private Meeting resolveMeetingOptional(final String meetingId) {
        final String key = meetingId != null ? meetingId.trim() : "";
        return meetingRepository.findById(key)
                .or(() -> meetingRepository.findByMeetingCode(key))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(key))
                .orElse(null);
    }

    private String canonicalKey(final Meeting meeting, final String rawMeetingId) {
        return meeting != null && meeting.getId() != null
                ? meeting.getId()
                : (rawMeetingId != null ? rawMeetingId.trim().toLowerCase(Locale.ROOT) : "default");
    }

    public List<WhiteboardElement> getBoardElements(final String meetingId) {
        final Meeting meeting = resolveMeetingOptional(meetingId);
        final String key = canonicalKey(meeting, meetingId);
        final List<WhiteboardElement> list = roomBoards.get(key);
        return list != null ? new ArrayList<>(list) : Collections.emptyList();
    }

    public WhiteboardEvent applyAndBroadcast(final String meetingId, final WhiteboardEvent event) {
        if (event == null || event.getType() == null) {
            return event;
        }
        final Meeting meeting = resolveMeetingOptional(meetingId);
        final String key = canonicalKey(meeting, meetingId);
        final CopyOnWriteArrayList<WhiteboardElement> board =
                roomBoards.computeIfAbsent(key, k -> new CopyOnWriteArrayList<>());

        if (event.getTimestamp() == null) {
            event.setTimestamp(System.currentTimeMillis());
        }

        final String action = event.getType().toUpperCase(Locale.ROOT);
        switch (action) {
            case "ADD" -> {
                final WhiteboardElement el = event.getElement();
                if (el != null) {
                    if (el.getId() == null || el.getId().isBlank()) {
                        el.setId("wb-" + UUID.randomUUID().toString().substring(0, 10));
                    }
                    final boolean exists = board.stream().anyMatch(existing -> el.getId().equals(existing.getId()));
                    if (!exists) {
                        if (board.size() >= MAX_ELEMENTS_PER_ROOM) {
                            board.remove(0);
                        }
                        board.add(el);
                    }
                }
            }
            case "UNDO" -> {
                if (event.getElementId() != null && !event.getElementId().isBlank()) {
                    board.removeIf(el -> event.getElementId().equals(el.getId()));
                } else if (event.getSenderId() != null) {
                    for (int i = board.size() - 1; i >= 0; i--) {
                        if (event.getSenderId().equals(board.get(i).getAuthorId())) {
                            final WhiteboardElement removed = board.remove(i);
                            event.setElementId(removed.getId());
                            break;
                        }
                    }
                }
            }
            case "CLEAR" -> board.clear();
            default -> log.debug("Ignoring unknown whiteboard event type: {}", action);
        }

        final Set<String> destinations = new LinkedHashSet<>();
        if (meeting != null) {
            if (meeting.getId() != null) destinations.add(meeting.getId());
            if (meeting.getMeetingCode() != null) destinations.add(meeting.getMeetingCode());
        }
        if (meetingId != null && !meetingId.isBlank()) {
            destinations.add(meetingId.trim());
        }

        for (final String target : destinations) {
            messagingTemplate.convertAndSend("/topic/meetings/" + target + "/whiteboard", event);
        }

        return event;
    }
}
