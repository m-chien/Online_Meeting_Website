package com.meetspace.be.recording.repository;

import com.meetspace.be.recording.entity.Recording;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RecordingRepository extends MongoRepository<Recording, String> {
    List<Recording> findByMeetingId(String meetingId);
    Page<Recording> findAllByOrderByCreatedAtDesc(Pageable pageable);
}

