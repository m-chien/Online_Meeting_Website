package com.meetspace.be.chat;

import com.meetspace.be.chat.dto.ChatMessageResponse;
import com.meetspace.be.chat.dto.SendMessagePayload;
import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.chat.repository.MessageRepository;
import com.meetspace.be.chat.service.ChatService;
import com.meetspace.be.common.enums.MessageType;
import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.enums.ParticipantStatus;
import com.meetspace.be.common.exception.BusinessException;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import com.meetspace.be.user.entity.AppUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock
    private MeetingRepository meetingRepository;

    @Mock
    private MessageRepository messageRepository;

    @Mock
    private ParticipantRepository participantRepository;

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ChatService chatService;

    private Meeting sampleMeeting;
    private MeetingParticipant sampleParticipant;
    private AppUser sampleUser;

    @BeforeEach
    void setUp() {
        sampleUser = AppUser.builder()
                .id("user-1")
                .fullName("Alex Rivera")
                .email("alex@meetspace.io")
                .build();

        sampleMeeting = Meeting.builder()
                .id("meeting-10")
                .title("Team Standup")
                .allowChat(true)
                .build();

        sampleParticipant = MeetingParticipant.builder()
                .id("participant-50")
                .meeting(sampleMeeting)
                .user(sampleUser)
                .displayName("Alex Rivera")
                .role(ParticipantRole.HOST)
                .status(ParticipantStatus.JOINED)
                .build();
    }

    @Test
    @DisplayName("processAndSendMessage: Persists message and broadcasts over WebSocket STOMP topic")
    void processAndSendMessage_Success() {
        final SendMessagePayload payload = SendMessagePayload.builder()
                .content("Hello everyone!")
                .messageType(MessageType.TEXT)
                .participantId("participant-50")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(participantRepository.findById("participant-50")).thenReturn(Optional.of(sampleParticipant));
        when(messageRepository.save(any(MeetingMessage.class))).thenAnswer(i -> {
            MeetingMessage m = i.getArgument(0);
            m.setId("msg-999");
            m.setSentAt(Instant.now());
            return m;
        });

        final ChatMessageResponse response = chatService.processAndSendMessage("meeting-10", "participant-50", "user-1", payload);

        assertThat(response).isNotNull();
        assertThat(response.getContent()).isEqualTo("Hello everyone!");
        assertThat(response.getSender().getDisplayName()).isEqualTo("Alex Rivera");

        verify(messageRepository, times(1)).save(any(MeetingMessage.class));
        verify(messagingTemplate, times(1)).convertAndSend(eq("/topic/meetings/meeting-10/messages"), any(ChatMessageResponse.class));
    }

    @Test
    @DisplayName("processAndSendMessage: Throws exception when meeting has chat disabled")
    void processAndSendMessage_ChatDisabled() {
        sampleMeeting.setAllowChat(false);

        final SendMessagePayload payload = SendMessagePayload.builder()
                .content("Hello!")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));

        assertThatThrownBy(() -> chatService.processAndSendMessage("meeting-10", "participant-50", "user-1", payload))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("chat has been disabled");

        verify(messageRepository, never()).save(any(MeetingMessage.class));
        verify(messagingTemplate, never()).convertAndSend(anyString(), any(Object.class));
    }

    @Test
    @DisplayName("processAndSendMessage: Throws exception when participant is not actively JOINED")
    void processAndSendMessage_ParticipantNotJoined() {
        sampleParticipant.setStatus(ParticipantStatus.LEFT);

        final SendMessagePayload payload = SendMessagePayload.builder()
                .content("Can you hear me?")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(participantRepository.findById("participant-50")).thenReturn(Optional.of(sampleParticipant));

        assertThatThrownBy(() -> chatService.processAndSendMessage("meeting-10", "participant-50", "user-1", payload))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("while not actively in the meeting room");

        verify(messageRepository, never()).save(any(MeetingMessage.class));
    }

    @Test
    @DisplayName("processAndSendMessage: Throws exception when user attempts impersonation")
    void processAndSendMessage_ImpersonationDenied() {
        final SendMessagePayload payload = SendMessagePayload.builder()
                .content("Impersonated message")
                .build();

        when(meetingRepository.findById("meeting-10")).thenReturn(Optional.of(sampleMeeting));
        when(participantRepository.findById("participant-50")).thenReturn(Optional.of(sampleParticipant));

        // Caller is user-999 attempting to send as participant owned by user-1
        assertThatThrownBy(() -> chatService.processAndSendMessage("meeting-10", "participant-50", "user-999", payload))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Cannot send message using another participant identity");

        verify(messageRepository, never()).save(any(MeetingMessage.class));
    }
}
