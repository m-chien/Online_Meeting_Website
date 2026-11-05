package com.meetspace.be.meeting;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.MeetingType;
import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.meeting.dto.CreateInstantMeetingRequest;
import com.meetspace.be.meeting.dto.CreateScheduledMeetingRequest;
import com.meetspace.be.meeting.dto.MeetingResponse;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.meeting.service.MeetingService;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MeetingServiceTest {

    @Mock
    private MeetingRepository meetingRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ParticipantRepository participantRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private MeetingService meetingService;

    private AppUser sampleHost;
    private Meeting sampleMeeting;

    @BeforeEach
    void setUp() {
        sampleHost = AppUser.builder()
                .id("user-1")
                .fullName("Alex Rivera")
                .email("alex@meetspace.io")
                .build();

        sampleMeeting = Meeting.builder()
                .id("meeting-100")
                .meetingCode("msp-abc-xyz")
                .title("Design Sync")
                .host(sampleHost)
                .status(MeetingStatus.SCHEDULED)
                .meetingType(MeetingType.SCHEDULED)
                .build();
    }

    @Test
    @DisplayName("createInstantMeeting: Creates LIVE meeting and registers Host as participant")
    void createInstantMeeting_Success() {
        final CreateInstantMeetingRequest request = CreateInstantMeetingRequest.builder()
                .title("Quick 1:1")
                .allowChat(true)
                .allowGuest(true)
                .allowScreenShare(true)
                .build();

        when(userRepository.findById("user-1")).thenReturn(Optional.of(sampleHost));
        when(meetingRepository.existsByMeetingCode(anyString())).thenReturn(false);
        when(meetingRepository.save(any(Meeting.class))).thenAnswer(invocation -> {
            Meeting m = invocation.getArgument(0);
            m.setId("meeting-101");
            return m;
        });

        final MeetingResponse response = meetingService.createInstantMeeting("user-1", request);

        assertThat(response).isNotNull();
        assertThat(response.getTitle()).isEqualTo("Quick 1:1");
        assertThat(response.getStatus()).isEqualTo(MeetingStatus.LIVE);
        assertThat(response.getMeetingType()).isEqualTo(MeetingType.INSTANT);
        verify(participantRepository, times(1)).save(any(MeetingParticipant.class));
    }

    @Test
    @DisplayName("createScheduledMeeting: Throws exception when end time is before start time")
    void createScheduledMeeting_InvalidTimes_ThrowsException() {
        final Instant now = Instant.now();
        final CreateScheduledMeetingRequest request = CreateScheduledMeetingRequest.builder()
                .title("Invalid Meeting")
                .scheduledStartAt(now.plus(2, ChronoUnit.HOURS))
                .scheduledEndAt(now.plus(1, ChronoUnit.HOURS)) // End before start
                .build();

        when(userRepository.findById("user-1")).thenReturn(Optional.of(sampleHost));

        assertThatThrownBy(() -> meetingService.createScheduledMeeting("user-1", request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Scheduled end time must be after scheduled start time");

        verify(meetingRepository, never()).save(any(Meeting.class));
    }

    @Test
    @DisplayName("startMeeting: Changes status from SCHEDULED to LIVE")
    void startMeeting_Success() {
        when(meetingRepository.findById("meeting-100")).thenReturn(Optional.of(sampleMeeting));
        when(meetingRepository.save(any(Meeting.class))).thenReturn(sampleMeeting);

        final MeetingResponse response = meetingService.startMeeting("meeting-100", "user-1");

        assertThat(response.getStatus()).isEqualTo(MeetingStatus.LIVE);
        assertThat(sampleMeeting.getStartedAt()).isNotNull();
    }

    @Test
    @DisplayName("endMeeting: Concludes meeting and sets active participants to LEFT")
    void endMeeting_Success() {
        sampleMeeting.setStatus(MeetingStatus.LIVE);

        final MeetingParticipant activeParticipant = MeetingParticipant.builder()
                .id("participant-50")
                .meeting(sampleMeeting)
                .role(ParticipantRole.PARTICIPANT)
                .status(ParticipantStatus.JOINED)
                .build();

        when(meetingRepository.findById("meeting-100")).thenReturn(Optional.of(sampleMeeting));
        when(participantRepository.findByMeetingAndStatus(sampleMeeting, ParticipantStatus.JOINED))
                .thenReturn(List.of(activeParticipant));
        when(meetingRepository.save(any(Meeting.class))).thenReturn(sampleMeeting);

        final MeetingResponse response = meetingService.endMeeting("meeting-100", "user-1");

        assertThat(response.getStatus()).isEqualTo(MeetingStatus.ENDED);
        assertThat(activeParticipant.getStatus()).isEqualTo(ParticipantStatus.LEFT);
        verify(participantRepository, times(1)).save(activeParticipant);
    }

    @Test
    @DisplayName("cancelMeeting: Cancels meeting successfully")
    void cancelMeeting_Success() {
        when(meetingRepository.findById("meeting-100")).thenReturn(Optional.of(sampleMeeting));
        when(meetingRepository.save(any(Meeting.class))).thenReturn(sampleMeeting);

        final MeetingResponse response = meetingService.cancelMeeting("meeting-100", "user-1");

        assertThat(response.getStatus()).isEqualTo(MeetingStatus.CANCELLED);
    }
}
