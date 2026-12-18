package com.meetspace.be.admin.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "admin_audit_logs")
public class AdminAuditLog {

    @Id
    private String id;

    @Indexed
    private String actorId;

    private String actorEmail;

    @Indexed
    private String action;

    @Indexed
    private String targetId;

    private String details;

    @Indexed
    @Builder.Default
    private Instant occurredAt = Instant.now();
}
