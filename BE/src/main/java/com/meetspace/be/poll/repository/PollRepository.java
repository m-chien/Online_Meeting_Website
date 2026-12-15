package com.meetspace.be.poll.repository;

import com.meetspace.be.poll.entity.MeetingPoll;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PollRepository extends MongoRepository<MeetingPoll, String> {
    List<MeetingPoll> findByMeetingIdOrderByCreatedAtDesc(String meetingId);
}
