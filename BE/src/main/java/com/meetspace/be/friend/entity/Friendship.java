package com.meetspace.be.friend.entity;

import com.meetspace.be.common.enums.FriendStatus;
import com.meetspace.be.user.entity.AppUser;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "friendships")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Friendship {

    @Id
    private String id;

    @DBRef
    @Indexed
    private AppUser requester;

    @DBRef
    @Indexed
    private AppUser recipient;

    @Indexed
    @Builder.Default
    private FriendStatus status = FriendStatus.PENDING;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
