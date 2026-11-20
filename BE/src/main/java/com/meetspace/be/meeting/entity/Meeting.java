package com.meetspace.be.meeting.entity;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.MeetingType;
import com.meetspace.be.common.enums.MeetingVisibility;
import com.meetspace.be.user.entity.AppUser;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "meetings")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Meeting {

    @Id
    private String id;

    @Indexed(unique = true)
    private String meetingCode;

    private String title;

    private String description;

    private MeetingType meetingType;

    @Indexed
    @Builder.Default
    private MeetingStatus status = MeetingStatus.SCHEDULED;

    @Builder.Default
    private MeetingVisibility visibility = MeetingVisibility.LINK_ACCESS;

    private String passwordHash;

    private Instant scheduledStartAt;

    private Instant scheduledEndAt;

    private Instant startedAt;

    private Instant endedAt;

    @Builder.Default
    private boolean waitingRoomEnabled = false;

    @Builder.Default
    private boolean allowGuest = true;

    @Builder.Default
    private boolean allowChat = true;

    @Builder.Default
    private boolean allowScreenShare = true;

    @Builder.Default
    private boolean allowRecording = true;

    @Builder.Default
    private boolean locked = false;

    @DBRef
    private AppUser host;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
