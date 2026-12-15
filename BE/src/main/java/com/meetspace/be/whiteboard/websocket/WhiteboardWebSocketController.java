package com.meetspace.be.whiteboard.websocket;

import com.meetspace.be.whiteboard.dto.WhiteboardEvent;
import com.meetspace.be.whiteboard.service.WhiteboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class WhiteboardWebSocketController {

    private final WhiteboardService whiteboardService;

    @MessageMapping("/meetings/{meetingId}/whiteboard.event")
    public void handleWhiteboardEvent(
            @DestinationVariable final String meetingId,
            @Payload final WhiteboardEvent event
    ) {
        whiteboardService.applyAndBroadcast(meetingId, event);
    }
}
