package com.meetspace.be.recording.service;

import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.common.util.SecurityUtils;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.recording.dto.RecordingResponse;
import com.meetspace.be.recording.entity.Recording;
import com.meetspace.be.recording.repository.RecordingRepository;
import com.meetspace.be.storage.minio.MinioProperties;
import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.StatObjectArgs;
import io.minio.StatObjectResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecordingService {

    private static final long MINIO_PART_SIZE_BYTES = 10L * 1024 * 1024;

    private final RecordingRepository recordingRepository;
    private final MeetingRepository meetingRepository;
    private final MinioClient minioClient;
    private final MinioProperties minioProperties;

    private final Object bucketLock = new Object();
    private final Path legacyRecordingDirectory = Paths.get("uploads", "recordings").toAbsolutePath().normalize();
    private volatile boolean bucketReady;

    public RecordingResponse saveRecording(
            final String meetingId,
            final String title,
            final String hostName,
            final String duration,
            final MultipartFile file
    ) {
        final Meeting meeting = verifyCanManageRecording(meetingId);
        validateRecordingFile(file);

        final String contentType = normalizeVideoContentType(file.getContentType(), file.getOriginalFilename());
        final String extension = getExtension(file.getOriginalFilename(), contentType);
        final String objectKey = buildObjectKey(meetingId, extension);

        try (InputStream inputStream = file.getInputStream()) {
            ensureBucket();
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(minioProperties.getBucket())
                            .object(objectKey)
                            .stream(inputStream, file.getSize(), MINIO_PART_SIZE_BYTES)
                            .contentType(contentType)
                            .build()
            );
        } catch (final Exception ex) {
            log.error("Could not upload a meeting recording to object storage: {}", ex.getClass().getSimpleName());
            throw storageFailure("Không thể lưu bản ghi vào hệ thống lưu trữ.");
        }

        final Recording recording = Recording.builder()
                .meetingId(meetingId)
                .title(title != null && !title.isBlank() ? title.trim() : "Cuộc họp " + meetingId)
                .hostName(resolveHostName(meeting, hostName))
                .fileName("recording." + extension)
                // The existing BSON key is retained for compatibility; its value is now a MinIO object key.
                .filePath(objectKey)
                .contentType(contentType)
                .fileSizeBytes(file.getSize())
                .duration(duration != null ? duration : "00:00")
                .views(0)
                .build();

        try {
            final Recording saved = recordingRepository.save(recording);
            log.info("Saved meeting recording metadata {}", saved.getId());
            return RecordingResponse.fromEntity(saved);
        } catch (final RuntimeException ex) {
            deleteObjectQuietly(objectKey);
            throw ex;
        }
    }

    public Page<RecordingResponse> listRecordings(final Pageable pageable) {
        return recordingRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(RecordingResponse::fromEntity);
    }

    public RecordingResponse getRecordingById(final String id) {
        final Recording recording = findRecording(id);
        recording.setViews(recording.getViews() + 1);
        recordingRepository.save(recording);
        return RecordingResponse.fromEntity(recording);
    }

    public RecordingObjectInfo getObjectInfo(final String id) {
        final Recording recording = migrateLegacyRecordingIfNeeded(findRecording(id));
        try {
            ensureBucket();
            final StatObjectResponse object = minioClient.statObject(
                    StatObjectArgs.builder()
                            .bucket(minioProperties.getBucket())
                            .object(recording.getFilePath())
                            .build()
            );
            final String contentType = normalizeVideoContentType(
                    object.contentType() != null ? object.contentType() : recording.getContentType(),
                    recording.getFileName()
            );
            return new RecordingObjectInfo(recording, object.size(), contentType);
        } catch (final Exception ex) {
            log.error("Could not read recording metadata from object storage: {}", ex.getClass().getSimpleName());
            throw storageFailure("Không thể đọc bản ghi từ hệ thống lưu trữ.");
        }
    }

    public RecordingStream openStream(final RecordingObjectInfo objectInfo, final long offset, final long length) {
        if (offset < 0 || offset >= objectInfo.objectSize()) {
            throw new BusinessException(
                    "INVALID_RANGE",
                    "Requested recording range is outside the available data",
                    HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE
            );
        }

        try {
            final GetObjectArgs.Builder builder = GetObjectArgs.builder()
                    .bucket(minioProperties.getBucket())
                    .object(objectInfo.recording().getFilePath())
                    .offset(offset);
            if (length > 0) {
                builder.length(length);
            }
            final InputStream stream = minioClient.getObject(builder.build());
            return new RecordingStream(objectInfo.recording(), stream, objectInfo.objectSize(), objectInfo.contentType());
        } catch (final BusinessException ex) {
            throw ex;
        } catch (final Exception ex) {
            log.error("Could not open a meeting recording from object storage: {}", ex.getClass().getSimpleName());
            throw storageFailure("Không thể đọc bản ghi từ hệ thống lưu trữ.");
        }
    }

    public String getDownloadFileName(final String id) {
        final Recording recording = findRecording(id);
        final String extension = getExtension(recording.getFileName(), recording.getContentType());
        final String meetingKey = recording.getMeetingId() != null && !recording.getMeetingId().isBlank()
                ? recording.getMeetingId().replaceAll("[^a-zA-Z0-9_-]", "")
                : recording.getId();
        return "meetspace-" + meetingKey + "." + extension;
    }

    public void deleteRecording(final String id) {
        final Recording recording = findRecording(id);
        verifyCanManageRecording(recording.getMeetingId());
        if (isLegacyLocalRecording(recording)) {
            deleteLegacyRecordingFile(recording);
            recordingRepository.deleteById(recording.getId());
            return;
        }
        try {
            ensureBucket();
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(minioProperties.getBucket())
                            .object(recording.getFilePath())
                            .build()
            );
        } catch (final Exception ex) {
            log.error("Could not delete a meeting recording from object storage: {}", ex.getClass().getSimpleName());
            throw storageFailure("Không thể xóa bản ghi khỏi hệ thống lưu trữ.");
        }
        recordingRepository.deleteById(recording.getId());
    }

    private Recording findRecording(final String id) {
        return recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording", "id", id));
    }

    private Recording migrateLegacyRecordingIfNeeded(final Recording recording) {
        if (!isLegacyLocalRecording(recording)) {
            return recording;
        }

        final Path legacyPath = resolveLegacyRecordingPath(recording);
        if (legacyPath == null || !Files.isRegularFile(legacyPath)) {
            return recording;
        }

        final String contentType = normalizeVideoContentType(recording.getContentType(), recording.getFileName());
        final String objectKey = buildObjectKey(recording.getMeetingId(), getExtension(recording.getFileName(), contentType));
        try (InputStream inputStream = Files.newInputStream(legacyPath)) {
            final long fileSize = Files.size(legacyPath);
            ensureBucket();
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(minioProperties.getBucket())
                            .object(objectKey)
                            .stream(inputStream, fileSize, MINIO_PART_SIZE_BYTES)
                            .contentType(contentType)
                            .build()
            );
            recording.setFilePath(objectKey);
            recording.setFileSizeBytes(fileSize);
            recording.setContentType(contentType);
            final Recording migrated = recordingRepository.save(recording);
            log.info("Migrated legacy recording metadata {} to object storage", migrated.getId());
            return migrated;
        } catch (final Exception ex) {
            deleteObjectQuietly(objectKey);
            log.error("Could not migrate a legacy recording to object storage: {}", ex.getClass().getSimpleName());
            throw storageFailure("Không thể chuyển bản ghi cũ sang hệ thống lưu trữ.");
        }
    }

    private boolean isLegacyLocalRecording(final Recording recording) {
        return recording.getFilePath() != null && !recording.getFilePath().startsWith("meetings/");
    }

    private Path resolveLegacyRecordingPath(final Recording recording) {
        try {
            final Path candidate = Paths.get(recording.getFilePath()).toAbsolutePath().normalize();
            return candidate.startsWith(legacyRecordingDirectory) ? candidate : null;
        } catch (final RuntimeException ex) {
            return null;
        }
    }

    private void deleteLegacyRecordingFile(final Recording recording) {
        final Path legacyPath = resolveLegacyRecordingPath(recording);
        if (legacyPath == null) {
            return;
        }
        try {
            Files.deleteIfExists(legacyPath);
        } catch (final IOException ex) {
            log.warn("Could not remove a legacy recording file: {}", ex.getClass().getSimpleName());
        }
    }

    private Meeting verifyCanManageRecording(final String meetingId) {
        final Meeting meeting = meetingRepository.findById(meetingId)
                .or(() -> meetingRepository.findByMeetingCode(meetingId))
                .or(() -> meetingRepository.findByMeetingCodeIgnoreCase(meetingId))
                .orElseThrow(() -> new ResourceNotFoundException("Meeting", "id or code", meetingId));
        final String currentUserId = SecurityUtils.getCurrentUserId();
        final boolean isHost = meeting.getHost() != null && currentUserId.equals(meeting.getHost().getId());
        final boolean isAdmin = SecurityUtils.getCurrentUserPrincipal()
                .map(principal -> principal.getAuthorities().stream()
                        .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority())))
                .orElse(false);

        if (!isHost && !isAdmin) {
            throw new AccessDeniedException("Only the meeting host or an administrator can manage recordings");
        }
        if (!meeting.isAllowRecording() && !isAdmin) {
            throw new BusinessException("RECORDING_DISABLED", "Recording is disabled for this meeting", HttpStatus.FORBIDDEN);
        }
        return meeting;
    }

    private String resolveHostName(final Meeting meeting, final String requestedHostName) {
        if (meeting.getHost() != null && meeting.getHost().getFullName() != null
                && !meeting.getHost().getFullName().isBlank()) {
            return meeting.getHost().getFullName().trim();
        }
        return requestedHostName != null && !requestedHostName.isBlank()
                ? requestedHostName.trim()
                : "Chủ phòng";
    }

    private void validateRecordingFile(final MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("INVALID_RECORDING", "Vui lòng chọn tệp bản ghi hợp lệ.", HttpStatus.BAD_REQUEST);
        }
        final String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!contentType.isBlank() && !contentType.startsWith("video/") && !contentType.startsWith("audio/")) {
            throw new BusinessException("UNSUPPORTED_MEDIA", "Chỉ hỗ trợ tệp audio hoặc video.", HttpStatus.BAD_REQUEST);
        }
    }

    private void ensureBucket() throws Exception {
        if (bucketReady) {
            return;
        }
        synchronized (bucketLock) {
            if (bucketReady) {
                return;
            }
            final String bucket = minioProperties.getBucket();
            final boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
            }
            bucketReady = true;
        }
    }

    private void deleteObjectQuietly(final String objectKey) {
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder().bucket(minioProperties.getBucket()).object(objectKey).build()
            );
        } catch (final Exception cleanupError) {
            log.warn("Could not clean up an unlinked recording object: {}", cleanupError.getClass().getSimpleName());
        }
    }

    private String buildObjectKey(final String meetingId, final String extension) {
        final String safeMeetingId = meetingId == null || meetingId.isBlank()
                ? "unknown-meeting"
                : meetingId.trim().replaceAll("[^a-zA-Z0-9_-]", "-");
        return "meetings/" + safeMeetingId + "/" + Instant.now().toEpochMilli() + "-" + UUID.randomUUID() + "." + extension;
    }

    private String getExtension(final String filename, final String contentType) {
        if (filename != null) {
            final int separator = filename.lastIndexOf('.');
            if (separator >= 0 && separator + 1 < filename.length()) {
                final String candidate = filename.substring(separator + 1).toLowerCase();
                if (candidate.matches("[a-z0-9]{1,10}")) {
                    return candidate;
                }
            }
        }
        if (contentType != null && contentType.toLowerCase().contains("mp4")) {
            return "mp4";
        }
        return "webm";
    }

    private String normalizeVideoContentType(final String rawContentType, final String fileName) {
        if (rawContentType != null && !rawContentType.isBlank()) {
            final String base = rawContentType.split(";")[0].trim().toLowerCase();
            if (base.startsWith("video/") || base.startsWith("audio/")) {
                return base;
            }
        }
        final String extension = getExtension(fileName, "");
        if ("mp4".equals(extension)) {
            return "video/mp4";
        }
        if ("ogg".equals(extension) || "ogv".equals(extension)) {
            return "video/ogg";
        }
        return "video/webm";
    }

    private BusinessException storageFailure(final String message) {
        return new BusinessException("RECORDING_STORAGE_UNAVAILABLE", message, HttpStatus.SERVICE_UNAVAILABLE);
    }

    public record RecordingObjectInfo(Recording recording, long objectSize, String contentType) {
    }

    public record RecordingStream(Recording recording, InputStream inputStream, long objectSize, String contentType) {
    }
}
