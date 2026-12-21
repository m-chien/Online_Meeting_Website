package com.meetspace.be.admin.service;

import com.meetspace.be.admin.dto.AdminOverviewResponse;
import com.meetspace.be.admin.dto.AdminAuditLogResponse;
import com.meetspace.be.admin.dto.AdminMeetingResponse;
import com.meetspace.be.admin.dto.AdminRecordingResponse;
import com.meetspace.be.admin.dto.AdminUserResponse;
import com.meetspace.be.admin.entity.AdminAuditLog;
import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.recording.repository.RecordingRepository;
import com.meetspace.be.recording.entity.Recording;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;
    private final RecordingRepository recordingRepository;
    private final MongoTemplate mongoTemplate;
    private final AdminAuditService adminAuditService;

    public AdminOverviewResponse getOverview() {
        final long enabledUsers = userRepository.countByEnabled(true);
        final long disabledUsers = userRepository.countByEnabled(false);
        final long scheduledMeetings = meetingRepository.countByStatus(MeetingStatus.SCHEDULED);
        final long liveMeetings = meetingRepository.countByStatus(MeetingStatus.LIVE);
        final long endedMeetings = meetingRepository.countByStatus(MeetingStatus.ENDED);
        final long cancelledMeetings = meetingRepository.countByStatus(MeetingStatus.CANCELLED);

        return new AdminOverviewResponse(
                userRepository.count(),
                enabledUsers,
                disabledUsers,
                meetingRepository.count(),
                scheduledMeetings,
                liveMeetings,
                endedMeetings,
                cancelledMeetings,
                recordingRepository.count()
        );
    }

    public Page<AdminUserResponse> listUsers(
            final String keyword,
            final AccountRole role,
            final Boolean enabled,
            final Pageable pageable
    ) {
        final Pageable boundedPageable = PageRequest.of(
                pageable.getPageNumber(),
                Math.max(1, Math.min(pageable.getPageSize(), 100)),
                pageable.getSort()
        );
        final Criteria criteria = userCriteria(keyword, role, enabled);
        final Query dataQuery = new Query();
        final Query countQuery = new Query();
        if (criteria != null) {
            dataQuery.addCriteria(criteria);
            countQuery.addCriteria(userCriteria(keyword, role, enabled));
        }
        dataQuery.with(boundedPageable);

        final List<AdminUserResponse> users = mongoTemplate.find(dataQuery, AppUser.class).stream()
                .map(AdminUserResponse::fromEntity)
                .toList();
        final long total = mongoTemplate.count(countQuery, AppUser.class);
        return new PageImpl<>(users, boundedPageable, total);
    }

    public AdminUserResponse getUser(final String id) {
        final AppUser user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return AdminUserResponse.fromEntity(user);
    }

    public Page<AdminMeetingResponse> listMeetings(
            final String keyword,
            final MeetingStatus status,
            final String hostId,
            final Instant from,
            final Instant to,
            final Pageable pageable
    ) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BusinessException(
                    "INVALID_DATE_RANGE",
                    "The start date must be earlier than or equal to the end date",
                    HttpStatus.BAD_REQUEST
            );
        }
        final Pageable boundedPageable = PageRequest.of(
                pageable.getPageNumber(),
                Math.max(1, Math.min(pageable.getPageSize(), 100)),
                pageable.getSort()
        );
        final Query dataQuery = new Query();
        final Query countQuery = new Query();
        final Criteria dataCriteria = meetingCriteria(keyword, status, hostId, from, to);
        if (dataCriteria != null) {
            dataQuery.addCriteria(dataCriteria);
            countQuery.addCriteria(meetingCriteria(keyword, status, hostId, from, to));
        }
        dataQuery.with(boundedPageable);

        final List<AdminMeetingResponse> meetings = mongoTemplate.find(dataQuery, Meeting.class).stream()
                .map(AdminMeetingResponse::fromEntity)
                .toList();
        final long total = mongoTemplate.count(countQuery, Meeting.class);
        return new PageImpl<>(meetings, boundedPageable, total);
    }

    public AdminMeetingResponse getMeeting(final String id) {
        final Meeting meeting = meetingRepository.findById(id)
                .or(() -> meetingRepository.findByMeetingCode(id))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(id))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id", id));
        return AdminMeetingResponse.fromEntity(meeting);
    }

    public Page<AdminRecordingResponse> listRecordings(
            final String keyword,
            final String meetingId,
            final Instant from,
            final Instant to,
            final Pageable pageable
    ) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BusinessException(
                    "INVALID_DATE_RANGE",
                    "The start date must be earlier than or equal to the end date",
                    HttpStatus.BAD_REQUEST
            );
        }
        final Pageable boundedPageable = PageRequest.of(
                pageable.getPageNumber(),
                Math.max(1, Math.min(pageable.getPageSize(), 100)),
                pageable.getSort()
        );
        final Query dataQuery = new Query();
        final Query countQuery = new Query();
        final Criteria criteria = recordingCriteria(keyword, meetingId, from, to);
        if (criteria != null) {
            dataQuery.addCriteria(criteria);
            countQuery.addCriteria(recordingCriteria(keyword, meetingId, from, to));
        }
        dataQuery.with(boundedPageable);

        final List<AdminRecordingResponse> recordings = mongoTemplate.find(dataQuery, Recording.class).stream()
                .map(AdminRecordingResponse::fromEntity)
                .toList();
        final long total = mongoTemplate.count(countQuery, Recording.class);
        return new PageImpl<>(recordings, boundedPageable, total);
    }

    public Page<AdminAuditLogResponse> listAuditLogs(
            final String actorId,
            final String action,
            final String targetId,
            final Instant from,
            final Instant to,
            final Pageable pageable
    ) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BusinessException(
                    "INVALID_DATE_RANGE",
                    "The start date must be earlier than or equal to the end date",
                    HttpStatus.BAD_REQUEST
            );
        }
        final Pageable boundedPageable = PageRequest.of(
                pageable.getPageNumber(),
                Math.max(1, Math.min(pageable.getPageSize(), 100)),
                pageable.getSort()
        );
        final Criteria criteria = auditLogCriteria(actorId, action, targetId, from, to);
        final Query dataQuery = new Query();
        final Query countQuery = new Query();
        if (criteria != null) {
            dataQuery.addCriteria(criteria);
            countQuery.addCriteria(auditLogCriteria(actorId, action, targetId, from, to));
        }
        dataQuery.with(boundedPageable);

        final List<AdminAuditLogResponse> logs = mongoTemplate.find(dataQuery, AdminAuditLog.class).stream()
                .map(AdminAuditLogResponse::fromEntity)
                .toList();
        final long total = mongoTemplate.count(countQuery, AdminAuditLog.class);
        return new PageImpl<>(logs, boundedPageable, total);
    }

    public AdminUserResponse updateUserStatus(final String id, final boolean enabled) {
        final AppUser user = findUser(id);
        if (user.isEnabled() == enabled) {
            return AdminUserResponse.fromEntity(user);
        }

        final String actorId = SecurityUtils.getCurrentUserId();
        if (!enabled && actorId.equals(user.getId())) {
            throw new BusinessException("CANNOT_DISABLE_SELF", "Administrators cannot disable their own account", HttpStatus.BAD_REQUEST);
        }
        if (user.getAccountRole() == AccountRole.ADMIN) {
            throw new BusinessException(
                    "ADMIN_ACCOUNT_READ_ONLY",
                    "Administrator accounts cannot be disabled from user management",
                    HttpStatus.FORBIDDEN
            );
        }
        user.setEnabled(enabled);
        user.setUpdatedAt(Instant.now());
        final AppUser savedUser = userRepository.save(user);
        adminAuditService.record(
                "USER_STATUS_CHANGED",
                user.getId(),
                enabled ? "Mở khóa tài khoản" : "Khóa tài khoản"
        );
        return AdminUserResponse.fromEntity(savedUser);
    }

    private AppUser findUser(final String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    private Criteria meetingCriteria(
            final String keyword,
            final MeetingStatus status,
            final String hostId,
            final Instant from,
            final Instant to
    ) {
        final List<Criteria> filters = new ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            final Pattern pattern = Pattern.compile(Pattern.quote(keyword.trim()), Pattern.CASE_INSENSITIVE);
            filters.add(new Criteria().orOperator(
                    Criteria.where("title").regex(pattern),
                    Criteria.where("meetingCode").regex(pattern)
            ));
        }
        if (status != null) {
            filters.add(Criteria.where("status").is(status));
        }
        if (hostId != null && !hostId.isBlank()) {
            filters.add(Criteria.where("host.$id").is(hostId.trim()));
        }
        if (from != null || to != null) {
            final Criteria createdAt = Criteria.where("createdAt");
            if (from != null) {
                createdAt.gte(from);
            }
            if (to != null) {
                createdAt.lte(to);
            }
            filters.add(createdAt);
        }
        if (filters.isEmpty()) {
            return null;
        }
        return new Criteria().andOperator(filters.toArray(Criteria[]::new));
    }

    private Criteria recordingCriteria(
            final String keyword,
            final String meetingId,
            final Instant from,
            final Instant to
    ) {
        final List<Criteria> filters = new ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            final Pattern pattern = Pattern.compile(Pattern.quote(keyword.trim()), Pattern.CASE_INSENSITIVE);
            filters.add(new Criteria().orOperator(
                    Criteria.where("title").regex(pattern),
                    Criteria.where("hostName").regex(pattern),
                    Criteria.where("meetingId").regex(pattern)
            ));
        }
        if (meetingId != null && !meetingId.isBlank()) {
            filters.add(Criteria.where("meetingId").is(meetingId.trim()));
        }
        if (from != null || to != null) {
            final Criteria createdAt = Criteria.where("createdAt");
            if (from != null) {
                createdAt.gte(from);
            }
            if (to != null) {
                createdAt.lte(to);
            }
            filters.add(createdAt);
        }
        if (filters.isEmpty()) {
            return null;
        }
        return new Criteria().andOperator(filters.toArray(Criteria[]::new));
    }

    private Criteria auditLogCriteria(
            final String actorId,
            final String action,
            final String targetId,
            final Instant from,
            final Instant to
    ) {
        final List<Criteria> filters = new ArrayList<>();
        if (actorId != null && !actorId.isBlank()) {
            filters.add(Criteria.where("actorId").is(actorId.trim()));
        }
        if (action != null && !action.isBlank()) {
            filters.add(Criteria.where("action").is(action.trim()));
        }
        if (targetId != null && !targetId.isBlank()) {
            filters.add(Criteria.where("targetId").is(targetId.trim()));
        }
        if (from != null || to != null) {
            final Criteria occurredAt = Criteria.where("occurredAt");
            if (from != null) {
                occurredAt.gte(from);
            }
            if (to != null) {
                occurredAt.lte(to);
            }
            filters.add(occurredAt);
        }
        if (filters.isEmpty()) {
            return null;
        }
        return new Criteria().andOperator(filters.toArray(Criteria[]::new));
    }

    private Criteria userCriteria(final String keyword, final AccountRole role, final Boolean enabled) {
        final List<Criteria> filters = new ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            final Pattern pattern = Pattern.compile(Pattern.quote(keyword.trim()), Pattern.CASE_INSENSITIVE);
            filters.add(new Criteria().orOperator(
                    Criteria.where("_id").is(keyword.trim()),
                    Criteria.where("fullName").regex(pattern),
                    Criteria.where("email").regex(pattern)
            ));
        }
        if (role != null) {
            filters.add(Criteria.where("accountRole").is(role));
        }
        if (enabled != null) {
            filters.add(Criteria.where("enabled").is(enabled));
        }
        if (filters.isEmpty()) {
            return null;
        }
        return new Criteria().andOperator(filters.toArray(Criteria[]::new));
    }
}
