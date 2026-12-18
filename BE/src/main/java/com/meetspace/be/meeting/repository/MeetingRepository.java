package com.meetspace.be.meeting.repository;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.user.entity.AppUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingRepository extends MongoRepository<Meeting, String> {

    Optional<Meeting> findByMeetingCode(String meetingCode);

    Optional<Meeting> findByMeetingCodeIgnoreCase(String meetingCode);

    boolean existsByMeetingCode(String meetingCode);

    long countByStatus(MeetingStatus status);

    Page<Meeting> findByStatus(MeetingStatus status, Pageable pageable);

    List<Meeting> findByStatus(MeetingStatus status);

    List<Meeting> findByStatusIn(Collection<MeetingStatus> statuses);

    @Query("{ 'status': ?0, $or: [ { 'title': { $regex: ?1, $options: 'i' } }, { 'meetingCode': { $regex: ?1, $options: 'i' } } ] }")
    Page<Meeting> findByStatusAndKeyword(MeetingStatus status, String keyword, Pageable pageable);

    @Query("{ $or: [ { 'title': { $regex: ?0, $options: 'i' } }, { 'meetingCode': { $regex: ?0, $options: 'i' } } ] }")
    Page<Meeting> findByKeyword(String keyword, Pageable pageable);

    Page<Meeting> findByHost(AppUser host, Pageable pageable);

    List<Meeting> findByHost(AppUser host);

    Page<Meeting> findByHostAndStatusIn(AppUser host, Collection<MeetingStatus> statuses, Pageable pageable);
}
