package com.meetspace.be.chat.repository;

import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.meeting.entity.Meeting;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MessageRepository extends MongoRepository<MeetingMessage, String> {

    Page<MeetingMessage> findByMeetingAndDeletedAtIsNullOrderBySentAtAsc(Meeting meeting, Pageable pageable);
}
