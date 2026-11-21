package com.meetspace.be.friend.repository;

import com.meetspace.be.common.enums.FriendStatus;
import com.meetspace.be.friend.entity.Friendship;
import com.meetspace.be.user.entity.AppUser;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendshipRepository extends MongoRepository<Friendship, String> {

    List<Friendship> findByRequesterOrRecipientOrderByUpdatedAtDesc(AppUser requester, AppUser recipient);

    List<Friendship> findByRequesterAndStatus(AppUser requester, FriendStatus status);

    List<Friendship> findByRecipientAndStatus(AppUser recipient, FriendStatus status);

    Optional<Friendship> findByRequesterAndRecipient(AppUser requester, AppUser recipient);
}
