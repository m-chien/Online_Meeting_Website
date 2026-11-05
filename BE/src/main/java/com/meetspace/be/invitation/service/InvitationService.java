package com.meetspace.be.invitation.service;

import com.meetspace.be.common.enums.InvitationStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.common.util.CodeGenerator;
import com.meetspace.be.invitation.dto.CreateInvitationRequest;
import com.meetspace.be.invitation.dto.InvitationResponse;
import com.meetspace.be.invitation.entity.MeetingInvitation;
import com.meetspace.be.invitation.repository.InvitationRepository;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.security.jwt.JwtTokenProvider;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InvitationService {

    private final MeetingRepository meetingRepository;
    private final InvitationRepository invitationRepository;
    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;

    @Transactional
    public InvitationResponse createInvitation(final String meetingId, final String inviterId, final CreateInvitationRequest request) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        final AppUser inviter = userRepository.findById(inviterId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", inviterId));

        final String email = request.getInviteeEmail().trim().toLowerCase();

        // Check if invitee is already an existing user in the system
        final AppUser invitee = userRepository.findByEmail(email).orElse(null);

        // Generate unguessable invitation token
        final String rawToken = CodeGenerator.generateToken(32);
        final String tokenHash = jwtTokenProvider.hashToken(rawToken);

        final MeetingInvitation invitation = MeetingInvitation.builder()
                .meeting(meeting)
                .inviter(inviter)
                .invitee(invitee)
                .inviteeEmail(email)
                .invitationTokenHash(tokenHash)
                .status(InvitationStatus.PENDING)
                .expiresAt(Instant.now().plus(48, ChronoUnit.HOURS))
                .build();

        final MeetingInvitation saved = invitationRepository.save(invitation);

        final InvitationResponse response = InvitationResponse.fromEntity(saved);
        response.setInvitationToken(rawToken); // Only return raw token once upon creation
        return response;
    }

    @Transactional(readOnly = true)
    public List<InvitationResponse> getMeetingInvitations(final String meetingId) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", meetingId));

        return invitationRepository.findByMeeting(meeting).stream()
                .map(InvitationResponse::fromEntity)
                .toList();
    }

    @Transactional
    public InvitationResponse acceptInvitation(final String rawToken, final String optionalUserId) {
        final String tokenHash = jwtTokenProvider.hashToken(rawToken);
        final MeetingInvitation invitation = invitationRepository.findByInvitationTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException("INVALID_INVITATION", "Invitation not found or invalid", HttpStatus.NOT_FOUND));

        if (invitation.isExpired()) {
            invitation.setStatus(InvitationStatus.EXPIRED);
            invitationRepository.save(invitation);
            throw new BusinessException("INVITATION_EXPIRED", "This meeting invitation has expired", HttpStatus.BAD_REQUEST);
        }

        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new BusinessException("INVITATION_ALREADY_USED", "This invitation has already been processed", HttpStatus.BAD_REQUEST);
        }

        if (optionalUserId != null && invitation.getInvitee() == null) {
            userRepository.findById(optionalUserId).ifPresent(invitation::setInvitee);
        }

        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setRespondedAt(Instant.now());

        final MeetingInvitation saved = invitationRepository.save(invitation);
        return InvitationResponse.fromEntity(saved);
    }

    @Transactional
    public InvitationResponse declineInvitation(final String rawToken) {
        final String tokenHash = jwtTokenProvider.hashToken(rawToken);
        final MeetingInvitation invitation = invitationRepository.findByInvitationTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException("INVALID_INVITATION", "Invitation not found or invalid", HttpStatus.NOT_FOUND));

        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new BusinessException("INVITATION_ALREADY_USED", "This invitation has already been processed", HttpStatus.BAD_REQUEST);
        }

        invitation.setStatus(InvitationStatus.DECLINED);
        invitation.setRespondedAt(Instant.now());

        final MeetingInvitation saved = invitationRepository.save(invitation);
        return InvitationResponse.fromEntity(saved);
    }
}
