package com.meetspace.be.meeting.scheduler;

import com.meetspace.be.meeting.service.MeetingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Automatically opens scheduled meeting rooms when scheduledStartAt is reached
 * and automatically closes active scheduled meetings when scheduledEndAt expires.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MeetingLifecycleScheduler {

    private final MeetingService meetingService;

    @Scheduled(fixedRate = 10_000)
    public void processScheduledMeetings() {
        try {
            meetingService.reconcileAllScheduledAndLiveMeetings();
        } catch (final Exception ex) {
            log.warn("Error during scheduled meeting lifecycle sync: {}", ex.getMessage());
        }
    }
}
