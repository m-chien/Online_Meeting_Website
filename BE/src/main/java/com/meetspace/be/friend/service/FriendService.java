package com.meetspace.be.friend.service;

import com.meetspace.be.common.enums.FriendStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.friend.dto.FriendRequestDto;
import com.meetspace.be.friend.dto.FriendResponse;
import com.meetspace.be.friend.dto.FriendsOverviewResponse;
import com.meetspace.be.friend.entity.Friendship;
import com.meetspace.be.friend.repository.FriendshipRepository;
import com.meetspace.be.user.dto.UserResponse;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class FriendService {

    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public FriendsOverviewResponse getOverview(final String userId) {
        final AppUser me = findUser(userId);
        final List<Friendship> all = friendshipRepository.findByRequesterOrRecipientOrderByUpdatedAtDesc(me, me);

        final List<FriendResponse> friends = new ArrayList<>();
        final List<FriendResponse> incoming = new ArrayList<>();
        final List<FriendResponse> outgoing = new ArrayList<>();

        for (final Friendship f : all) {
            if (f.getRequester() == null || f.getRecipient() == null) continue;
            final boolean isRequester = userId.equals(f.getRequester().getId());
            final AppUser peer = isRequester ? f.getRecipient() : f.getRequester();

            if (f.getStatus() == FriendStatus.ACCEPTED) {
                friends.add(toResponse(f, peer, "ACCEPTED"));
            } else if (f.getStatus() == FriendStatus.PENDING) {
                if (isRequester) {
                    outgoing.add(toResponse(f, peer, "PENDING_SENT"));
                } else {
                    incoming.add(toResponse(f, peer, "PENDING_RECEIVED"));
                }
            }
        }

        return FriendsOverviewResponse.builder()
                .friends(friends)
                .incomingRequests(incoming)
                .outgoingRequests(outgoing)
                .build();
    }

    @Transactional(readOnly = true)
    public List<FriendResponse> searchPeopleWithRelation(final String userId, final String keyword) {
        final AppUser me = findUser(userId);
        final String trimmed = keyword != null ? keyword.trim() : "";

        final List<AppUser> candidates = userRepository
                .searchUsers(trimmed, PageRequest.of(0, 50))
                .getContent();

        final List<Friendship> relations = friendshipRepository.findByRequesterOrRecipientOrderByUpdatedAtDesc(me, me);
        final Map<String, Friendship> relationByPeerId = new HashMap<>();
        for (final Friendship f : relations) {
            if (f.getRequester() == null || f.getRecipient() == null) continue;
            final String peerId = userId.equals(f.getRequester().getId())
                    ? f.getRecipient().getId()
                    : f.getRequester().getId();
            relationByPeerId.putIfAbsent(peerId, f);
        }

        final List<FriendResponse> results = new ArrayList<>();
        for (final AppUser u : candidates) {
            if (userId.equals(u.getId())) continue;
            final Friendship rel = relationByPeerId.get(u.getId());
            if (rel == null) {
                results.add(FriendResponse.builder()
                        .friendshipId(null)
                        .user(UserResponse.fromEntity(u))
                        .relationStatus("NONE")
                        .build());
            } else {
                final String status;
                if (rel.getStatus() == FriendStatus.ACCEPTED) {
                    status = "ACCEPTED";
                } else if (userId.equals(rel.getRequester().getId())) {
                    status = "PENDING_SENT";
                } else {
                    status = "PENDING_RECEIVED";
                }
                results.add(toResponse(rel, u, status));
            }
        }
        return results;
    }

    @Transactional
    public FriendResponse sendFriendRequest(final String userId, final FriendRequestDto request) {
        final AppUser me = findUser(userId);

        final AppUser target;
        if (request.getTargetUserId() != null && !request.getTargetUserId().isBlank()) {
            target = findUser(request.getTargetUserId().trim());
        } else if (request.getEmail() != null && !request.getEmail().isBlank()) {
            final String normalizedEmail = request.getEmail().toLowerCase(Locale.ROOT).trim();
            target = userRepository.findByEmail(normalizedEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "email", normalizedEmail));
        } else {
            throw new BusinessException("INVALID_FRIEND_TARGET", "Vui lòng chọn người dùng hoặc nhập email hợp lệ.", HttpStatus.BAD_REQUEST);
        }

        if (me.getId().equals(target.getId())) {
            throw new BusinessException("SELF_FRIEND_REQUEST", "Không thể tự gửi lời mời kết bạn cho chính mình.", HttpStatus.BAD_REQUEST);
        }

        final Optional<Friendship> direct = friendshipRepository.findByRequesterAndRecipient(me, target);
        if (direct.isPresent()) {
            final Friendship existing = direct.get();
            if (existing.getStatus() == FriendStatus.ACCEPTED) {
                throw new BusinessException("ALREADY_FRIENDS", "Hai người đã là bạn bè.", HttpStatus.BAD_REQUEST);
            }
            throw new BusinessException("REQUEST_ALREADY_SENT", "Bạn đã gửi lời mời kết bạn cho người này rồi.", HttpStatus.BAD_REQUEST);
        }

        final Optional<Friendship> reverse = friendshipRepository.findByRequesterAndRecipient(target, me);
        if (reverse.isPresent()) {
            final Friendship existing = reverse.get();
            if (existing.getStatus() == FriendStatus.ACCEPTED) {
                throw new BusinessException("ALREADY_FRIENDS", "Hai người đã là bạn bè.", HttpStatus.BAD_REQUEST);
            }
            // Mutual request -> auto-accept cleanly
            existing.setStatus(FriendStatus.ACCEPTED);
            existing.setUpdatedAt(Instant.now());
            final Friendship saved = friendshipRepository.save(existing);
            return toResponse(saved, target, "ACCEPTED");
        }

        final Friendship created = friendshipRepository.save(
                Friendship.builder()
                        .requester(me)
                        .recipient(target)
                        .status(FriendStatus.PENDING)
                        .build()
        );
        return toResponse(created, target, "PENDING_SENT");
    }

    @Transactional
    public FriendResponse acceptRequest(final String userId, final String friendshipId) {
        final Friendship friendship = friendshipRepository.findById(friendshipId)
                .orElseThrow(() -> new ResourceNotFoundException("Friendship", "id", friendshipId));

        if (friendship.getRecipient() == null || !userId.equals(friendship.getRecipient().getId())) {
            throw new BusinessException("FORBIDDEN", "Bạn không có quyền chấp nhận lời mời này.", HttpStatus.FORBIDDEN);
        }

        friendship.setStatus(FriendStatus.ACCEPTED);
        friendship.setUpdatedAt(Instant.now());
        final Friendship saved = friendshipRepository.save(friendship);
        return toResponse(saved, saved.getRequester(), "ACCEPTED");
    }

    @Transactional
    public void removeOrDecline(final String userId, final String friendshipId) {
        final Friendship friendship = friendshipRepository.findById(friendshipId)
                .orElseThrow(() -> new ResourceNotFoundException("Friendship", "id", friendshipId));

        final boolean isRequester = friendship.getRequester() != null && userId.equals(friendship.getRequester().getId());
        final boolean isRecipient = friendship.getRecipient() != null && userId.equals(friendship.getRecipient().getId());

        if (!isRequester && !isRecipient) {
            throw new BusinessException("FORBIDDEN", "Bạn không có quyền thao tác trên quan hệ kết bạn này.", HttpStatus.FORBIDDEN);
        }

        friendshipRepository.delete(friendship);
    }

    private AppUser findUser(final String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
    }

    private FriendResponse toResponse(final Friendship f, final AppUser peer, final String relationStatus) {
        return FriendResponse.builder()
                .friendshipId(f.getId())
                .user(UserResponse.fromEntity(peer))
                .relationStatus(relationStatus)
                .createdAt(f.getCreatedAt())
                .updatedAt(f.getUpdatedAt())
                .build();
    }
}
