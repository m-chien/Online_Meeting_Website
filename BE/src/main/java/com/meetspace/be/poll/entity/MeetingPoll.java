package com.meetspace.be.poll.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Document(collection = "meeting_polls")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingPoll {

    @Id
    private String id;

    @Indexed
    private String meetingId;

    private String meetingCode;

    private String question;

    @Builder.Default
    private List<PollOption> options = new ArrayList<>();

    @Builder.Default
    private boolean allowMultiple = false;

    @Builder.Default
    private boolean closed = false;

    private String createdById;

    private String createdByName;

    @Builder.Default
    private Instant createdAt = Instant.now();

    private Instant closedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PollOption {
        private String id;
        private String text;
        @Builder.Default
        private Set<String> voterIds = new LinkedHashSet<>();
    }
}
