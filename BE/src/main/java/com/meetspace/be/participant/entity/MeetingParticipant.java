package com.meetspace.be.participant.entity;

import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.user.entity.AppUser;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "meeting_participants")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingParticipant {

    @Id
    private String id;

    @DBRef
    private Meeting meeting;

    @DBRef
    private AppUser user;

    private String displayName;

    private String email;

    @Builder.Default
    private ParticipantRole role = ParticipantRole.PARTICIPANT;

    @Indexed
    @Builder.Default
    private ParticipantStatus status = ParticipantStatus.JOINED;

    @Builder.Default
    private Instant joinedAt = Instant.now();

    private Instant leftAt;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
