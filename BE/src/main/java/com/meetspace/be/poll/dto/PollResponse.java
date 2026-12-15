package com.meetspace.be.poll.dto;

import com.meetspace.be.poll.entity.MeetingPoll;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PollResponse {

    private String id;
    private String meetingId;
    private String question;
    private boolean allowMultiple;
    private boolean closed;
    private String createdById;
    private String createdByName;
    private Instant createdAt;
    private Instant closedAt;
    private int totalVotes;
    private int totalVoters;
    private List<OptionSummary> options;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OptionSummary {
        private String id;
        private String text;
        private int votes;
        private List<String> voterIds;
    }

    public static PollResponse fromEntity(final MeetingPoll poll) {
        final List<OptionSummary> optionSummaries = new ArrayList<>();
        final Set<String> uniqueVoters = new HashSet<>();
        int totalVotes = 0;

        if (poll.getOptions() != null) {
            for (final MeetingPoll.PollOption opt : poll.getOptions()) {
                final Set<String> voters = opt.getVoterIds() != null ? opt.getVoterIds() : Set.of();
                uniqueVoters.addAll(voters);
                totalVotes += voters.size();
                optionSummaries.add(OptionSummary.builder()
                        .id(opt.getId())
                        .text(opt.getText())
                        .votes(voters.size())
                        .voterIds(new ArrayList<>(voters))
                        .build());
            }
        }

        return PollResponse.builder()
                .id(poll.getId())
                .meetingId(poll.getMeetingId())
                .question(poll.getQuestion())
                .allowMultiple(poll.isAllowMultiple())
                .closed(poll.isClosed())
                .createdById(poll.getCreatedById())
                .createdByName(poll.getCreatedByName())
                .createdAt(poll.getCreatedAt())
                .closedAt(poll.getClosedAt())
                .totalVotes(totalVotes)
                .totalVoters(uniqueVoters.size())
                .options(optionSummaries)
                .build();
    }
}
