package com.meetspace.be.participant;

import com.meetspace.be.common.enums.MeetingStatus;
import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.livekit.dto.LiveKitConnectionDetails;
import com.meetspace.be.livekit.service.LiveKitService;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.dto.JoinMeetingRequest;
import com.meetspace.be.participant.dto.JoinMeetingResponse;
import com.meetspace.be.participant.dto.ParticipantResponse;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import com.meetspace.be.participant.service.ParticipantService;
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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ParticipantServiceTest {

    @Mock
    private MeetingRepository meetingRepository;

    @Mock
    private ParticipantRepository participantRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private LiveKitService liveKitService;

    @InjectMocks
    private ParticipantService participantService;

    private AppUser sampleHost;
    private AppUser sampleGuest;
    private Meeting sampleMeeting;

    @BeforeEach
    void setUp() {
        sampleHost = AppUser.builder()
                .id("user-1")
                .fullName("Alex Rivera")
                .email("alex@meetspace.io")
                .build();

        sampleGuest = AppUser.builder()
                .id("user-2")
                .fullName("Jordan Lee")
                .email("jordan@meetspace.io")
                .build();

        sampleMeeting = Meeting.builder()
                .id("meeting-10")
                .meetingCode("msp-xyz-123")
                .title("Tech Architecture Sync")
                .host(sampleHost)
                .status(MeetingStatus.LIVE)
                .allowGuest(true)
                .waitingRoomEnabled(false)
                .build();
    }

    @Test
    @DisplayName("joinMeeting: Host joins and receives LiveKit credentials")
    void joinMeeting_Host_Success() {
        final JoinMeetingRequest request = JoinMeetingRequest.builder()
                .displayName("Alex Rivera")
                .build();

        final LiveKitConnectionDetails fakeDetails = LiveKitConnectionDetails.builder()
                .provider("LIVEKIT")
                .serverUrl("https://livekit.example.com")
                .roomName("meeting-meeting-10")
                .token("jwt-livekit-token")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(sampleHost));
        when(participantRepository.findAllByMeetingAndUserAndStatusOrderByJoinedAtDesc(eq(sampleMeeting), eq(sampleHost), eq(ParticipantStatus.JOINED)))
                .thenReturn(List.of());
        when(participantRepository.save(any(MeetingParticipant.class))).thenAnswer(i -> {
            MeetingParticipant p = i.getArgument(0);
            p.setId("participant-101");
            return p;
        });
        when(liveKitService.generateConnectionToken(eq("meeting-10"), eq("user-user-1"), eq("Alex Rivera"), eq(ParticipantRole.HOST)))
                .thenReturn(fakeDetails);

        final JoinMeetingResponse response = participantService.joinMeeting("meeting-10", "user-1", request);

        assertThat(response).isNotNull();
        assertThat(response.getParticipant().getRole()).isEqualTo(ParticipantRole.HOST);
        assertThat(response.getParticipant().getStatus()).isEqualTo(ParticipantStatus.JOINED);
        assertThat(response.getConnection().getToken()).isEqualTo("jwt-livekit-token");
    }

    @Test
    @DisplayName("joinMeeting: Non-host is placed in WAITING room when waiting room is enabled")
    void joinMeeting_WaitingRoom_Enabled() {
        sampleMeeting.setWaitingRoomEnabled(true);

        final JoinMeetingRequest request = JoinMeetingRequest.builder()
                .displayName("Jordan Lee")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(userRepository.findById("user-2")).thenReturn(Optional.of(sampleGuest));
        when(participantRepository.findAllByMeetingAndUserAndStatusOrderByJoinedAtDesc(eq(sampleMeeting), eq(sampleGuest), eq(ParticipantStatus.JOINED)))
                .thenReturn(List.of());
        when(participantRepository.save(any(MeetingParticipant.class))).thenAnswer(i -> {
            MeetingParticipant p = i.getArgument(0);
            p.setId("participant-102");
            return p;
        });

        final JoinMeetingResponse response = participantService.joinMeeting("meeting-10", "user-2", request);

        assertThat(response).isNotNull();
        assertThat(response.getParticipant().getStatus()).isEqualTo(ParticipantStatus.WAITING);
        assertThat(response.getConnection()).isNull(); // No LiveKit token until admitted
    }

    @Test
    @DisplayName("joinMeeting: Anonymous guest throws GUEST_NOT_ALLOWED when allowGuest is false")
    void joinMeeting_GuestDisallowed_ThrowsException() {
        sampleMeeting.setAllowGuest(false);

        final JoinMeetingRequest request = JoinMeetingRequest.builder()
                .displayName("Anonymous Guest")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));

        assertThatThrownBy(() -> participantService.joinMeeting("meeting-10", null, request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("does not permit guest participants");
    }

    @Test
    @DisplayName("admitParticipant: Host admits waiting participant to JOINED")
    void admitParticipant_Success() {
        final MeetingParticipant waitingParticipant = MeetingParticipant.builder()
                .id("participant-55")
                .meeting(sampleMeeting)
                .displayName("Waiting User")
                .status(ParticipantStatus.WAITING)
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(participantRepository.findById("participant-55")).thenReturn(Optional.of(waitingParticipant));
        when(participantRepository.save(any(MeetingParticipant.class))).thenAnswer(i -> i.getArgument(0));

        final ParticipantResponse admitted = participantService.admitParticipant("meeting-10", "participant-55", "user-1");

        assertThat(admitted.getStatus()).isEqualTo(ParticipantStatus.JOINED);
        assertThat(waitingParticipant.getStatus()).isEqualTo(ParticipantStatus.JOINED);
    }

    @Test
    @DisplayName("removeParticipant: Throws CANNOT_REMOVE_HOST when trying to kick meeting host")
    void removeParticipant_CannotRemoveHost() {
        final MeetingParticipant hostParticipant = MeetingParticipant.builder()
                .id("participant-1")
                .meeting(sampleMeeting)
                .role(ParticipantRole.HOST)
                .status(ParticipantStatus.JOINED)
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(participantRepository.findById("participant-1")).thenReturn(Optional.of(hostParticipant));

        assertThatThrownBy(() -> participantService.removeParticipant("meeting-10", "participant-1", "user-1"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Meeting Host cannot be removed");
    }
}
