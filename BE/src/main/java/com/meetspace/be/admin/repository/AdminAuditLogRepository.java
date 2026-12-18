package com.meetspace.be.admin.repository;

import com.meetspace.be.admin.entity.AdminAuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AdminAuditLogRepository extends MongoRepository<AdminAuditLog, String> {
}
