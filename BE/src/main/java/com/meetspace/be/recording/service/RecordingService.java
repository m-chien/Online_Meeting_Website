package com.meetspace.be.recording.service;

import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.recording.dto.RecordingResponse;
import com.meetspace.be.recording.entity.Recording;
import com.meetspace.be.recording.repository.RecordingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecordingService {

    private final RecordingRepository recordingRepository;
    private final Path uploadDir = Paths.get("uploads", "recordings");

    public RecordingResponse saveRecording(
            final String meetingId,
            final String title,
            final String hostName,
            final String duration,
            final MultipartFile file
    ) throws IOException {
        if (!Files.exists(uploadDir)) {
            Files.createDirectories(uploadDir);
        }

        final String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "recording.webm";
        final String fileExtension = originalFilename.contains(".")
                ? originalFilename.substring(originalFilename.lastIndexOf("."))
                : ".webm";

        final String uniqueFilename = UUID.randomUUID() + fileExtension;
        final Path targetPath = uploadDir.resolve(uniqueFilename);

        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        final Recording recording = Recording.builder()
                .meetingId(meetingId)
                .title(title != null && !title.isBlank() ? title : "Cuộc họp " + meetingId)
                .hostName(hostName != null && !hostName.isBlank() ? hostName : "Chủ phòng")
                .fileName(uniqueFilename)
                .filePath(targetPath.toAbsolutePath().toString())
                .contentType(normalizeVideoContentType(file.getContentType(), fileExtension))
                .fileSizeBytes(file.getSize())
                .duration(duration != null ? duration : "00:00")
                .views(0)
                .build();

        final Recording saved = recordingRepository.save(recording);
        log.info("Saved meeting recording {} to {}", saved.getId(), targetPath);
        return RecordingResponse.fromEntity(saved);
    }

    public Page<RecordingResponse> listRecordings(final Pageable pageable) {
        return recordingRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(RecordingResponse::fromEntity);
    }

    public RecordingResponse getRecordingById(final String id) {
        final Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording", "id", id));
        recording.setViews(recording.getViews() + 1);
        recordingRepository.save(recording);
        return RecordingResponse.fromEntity(recording);
    }

    public Resource getRecordingResource(final String id) {
        final Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording", "id", id));

        final File file = new File(recording.getFilePath());
        if (!file.exists()) {
            throw new ResourceNotFoundException("Recording file", "path", recording.getFilePath());
        }
        return new FileSystemResource(file);
    }

    public String getContentType(final String id) {
        final Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording", "id", id));
        final String name = recording.getFileName() != null ? recording.getFileName() : "";
        final String ext = name.contains(".") ? name.substring(name.lastIndexOf(".")) : ".webm";
        return normalizeVideoContentType(recording.getContentType(), ext);
    }

    public String getDownloadFileName(final String id) {
        final Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording", "id", id));
        final String ext = recording.getFileName() != null && recording.getFileName().endsWith(".mp4") ? ".mp4" : ".webm";
        final String code = recording.getMeetingId() != null && !recording.getMeetingId().isBlank()
                ? recording.getMeetingId().replaceAll("[^a-zA-Z0-9_-]", "")
                : recording.getId();
        return "meetspace-" + code + ext;
    }

    /**
     * Strip unquoted codec parameters like "video/webm;codecs=vp9,opus" that break Spring's MediaType.parseMediaType().
     */
    private String normalizeVideoContentType(final String rawContentType, final String fileExtension) {
        if (rawContentType != null && !rawContentType.isBlank()) {
            final String base = rawContentType.split(";")[0].trim().toLowerCase();
            if (base.startsWith("video/") || base.startsWith("audio/")) {
                return base;
            }
        }
        if (".mp4".equalsIgnoreCase(fileExtension)) {
            return "video/mp4";
        }
        if (".ogg".equalsIgnoreCase(fileExtension) || ".ogv".equalsIgnoreCase(fileExtension)) {
            return "video/ogg";
        }
        return "video/webm";
    }

    public void deleteRecording(final String id) {
        final Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording", "id", id));

        try {
            final Path path = Paths.get(recording.getFilePath());
            Files.deleteIfExists(path);
        } catch (IOException e) {
            log.warn("Could not delete physical recording file {}: {}", recording.getFilePath(), e.getMessage());
        }

        recordingRepository.deleteById(id);
    }
}

