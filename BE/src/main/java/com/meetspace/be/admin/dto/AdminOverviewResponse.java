package com.meetspace.be.admin.dto;

public record AdminOverviewResponse(
        long totalUsers,
        long enabledUsers,
        long disabledUsers,
        long totalMeetings,
        long scheduledMeetings,
        long liveMeetings,
        long endedMeetings,
        long cancelledMeetings,
        long totalRecordings
) {
}
