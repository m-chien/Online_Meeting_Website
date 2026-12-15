package com.meetspace.be.participant.repository;

import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.user.entity.AppUser;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParticipantRepository extends MongoRepository<MeetingParticipant, String> {

    List<MeetingParticipant> findByMeeting(Meeting meeting);

    List<MeetingParticipant> findByMeetingAndStatus(Meeting meeting, ParticipantStatus status);

    Optional<MeetingParticipant> findByMeetingAndUserAndStatus(Meeting meeting, AppUser user, ParticipantStatus status);

    List<MeetingParticipant> findAllByMeetingAndUserAndStatusOrderByJoinedAtDesc(Meeting meeting, AppUser user, ParticipantStatus status);

    List<MeetingParticipant> findByMeetingAndUserOrderByJoinedAtDesc(Meeting meeting, AppUser user);

    List<MeetingParticipant> findByUser(AppUser user);

    long countByMeeting(Meeting meeting);

    long countByMeetingAndStatus(Meeting meeting, ParticipantStatus status);

    Optional<MeetingParticipant> findByMeetingAndDisplayNameAndStatus(Meeting meeting, String displayName, ParticipantStatus status);
}
