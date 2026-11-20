package com.meetspace.be.user.service;

import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.common.exception.ResourceNotFoundException;
import com.meetspace.be.user.dto.UpdateProfileRequest;
import com.meetspace.be.user.dto.UserResponse;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class UserService {

    private static final long MAX_AVATAR_BYTES = 512 * 1024;
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"
    );

    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserResponse getUserProfile(final String userId) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        return UserResponse.fromEntity(user);
    }

    @Transactional
    public UserResponse updateProfile(final String userId, final UpdateProfileRequest request) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl().trim());
        }
        if (request.getBio() != null) {
            user.setBio(request.getBio().trim());
        }
        if (request.getEmailNotifs() != null) {
            user.setEmailNotifs(request.getEmailNotifs());
        }
        if (request.getReminderNotifs() != null) {
            user.setReminderNotifs(request.getReminderNotifs());
        }
        if (request.getPushNotifs() != null) {
            user.setPushNotifs(request.getPushNotifs());
        }

        final AppUser saved = userRepository.save(user);
        return UserResponse.fromEntity(saved);
    }

    @Transactional
    public UserResponse updateAvatar(final String userId, final MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("INVALID_AVATAR", "Vui lòng chọn tệp ảnh hợp lệ.", HttpStatus.BAD_REQUEST);
        }
        if (file.getSize() > MAX_AVATAR_BYTES) {
            throw new BusinessException("AVATAR_TOO_LARGE", "Ảnh đại diện không được vượt quá 512KB.", HttpStatus.BAD_REQUEST);
        }
        final String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw new BusinessException("UNSUPPORTED_MEDIA", "Chỉ hỗ trợ định dạng PNG, JPG, WEBP hoặc GIF.", HttpStatus.BAD_REQUEST);
        }

        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        try {
            final String base64 = Base64.getEncoder().encodeToString(file.getBytes());
            user.setAvatarUrl("data:" + contentType + ";base64," + base64);
        } catch (final IOException ex) {
            throw new BusinessException("AVATAR_READ_ERROR", "Không thể đọc dữ liệu ảnh tải lên.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        final AppUser saved = userRepository.save(user);
        return UserResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public Page<UserResponse> searchUsers(final String keyword, final Pageable pageable) {
        final String searchKeyword = keyword != null ? keyword.trim() : "";
        return userRepository.searchUsers(searchKeyword, pageable)
                .map(UserResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(final String userId) {
        final AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        return UserResponse.fromEntity(user);
    }
}
