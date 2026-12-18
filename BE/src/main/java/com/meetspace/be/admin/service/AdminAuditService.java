package com.meetspace.be.admin.service;

import com.meetspace.be.admin.entity.AdminAuditLog;
import com.meetspace.be.admin.repository.AdminAuditLogRepository;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.security.principal.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AdminAuditService {

    private final AdminAuditLogRepository auditLogRepository;

    public void record(final String action, final String targetId, final String details) {
        final UserPrincipal actor = SecurityUtils.getCurrentUserPrincipal()
                .orElseThrow(() -> new IllegalStateException("Admin audit requires an authenticated principal"));
        auditLogRepository.save(AdminAuditLog.builder()
                .actorId(actor.getId())
                .actorEmail(actor.getEmail())
                .action(action)
                .targetId(targetId)
                .details(details)
                .build());
    }
}
