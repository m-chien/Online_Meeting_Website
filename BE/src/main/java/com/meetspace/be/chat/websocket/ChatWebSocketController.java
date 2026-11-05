package com.meetspace.be.chat.websocket;

import com.meetspace.be.chat.dto.SendMessagePayload;
import com.meetspace.be.chat.service.ChatService;
import com.meetspace.be.security.principal.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatWebSocketController {

    private final ChatService chatService;

    @MessageMapping("/meetings/{meetingId}/chat.send")
    public void sendChatMessage(
            @DestinationVariable final String meetingId,
            @Payload @Valid final SendMessagePayload payload,
            final Principal principal
    ) {
        String authenticatedUserId = null;
        if (principal instanceof UsernamePasswordAuthenticationToken auth &&
            auth.getPrincipal() instanceof UserPrincipal userPrincipal) {
            authenticatedUserId = userPrincipal.getId();
        }

        log.debug("Received STOMP chat message for meeting {}, sender participant {}", meetingId, payload.getParticipantId());

        chatService.processAndSendMessage(
                meetingId,
                payload.getParticipantId(),
                authenticatedUserId,
                payload
        );
    }
}
