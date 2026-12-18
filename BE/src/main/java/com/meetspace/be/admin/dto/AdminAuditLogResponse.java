package com.meetspace.be.admin.dto;

import com.meetspace.be.admin.entity.AdminAuditLog;

import java.time.Instant;

public record AdminAuditLogResponse(
        String id,
        String actorId,
        String actorEmail,
        String action,
        String targetId,
        String details,
        Instant occurredAt
) {
    public static AdminAuditLogResponse fromEntity(final AdminAuditLog log) {
        return new AdminAuditLogResponse(
                log.getId(),
                log.getActorId(),
                log.getActorEmail(),
                log.getAction(),
                log.getTargetId(),
                log.getDetails(),
                log.getOccurredAt()
        );
    }
}
