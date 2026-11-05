package com.meetspace.be.invitation.repository;

import com.meetspace.be.invitation.entity.MeetingInvitation;
import com.meetspace.be.meeting.entity.Meeting;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InvitationRepository extends MongoRepository<MeetingInvitation, String> {

    List<MeetingInvitation> findByMeeting(Meeting meeting);

    Optional<MeetingInvitation> findByInvitationTokenHash(String tokenHash);

    Optional<MeetingInvitation> findByMeetingAndInviteeEmail(Meeting meeting, String inviteeEmail);
}
