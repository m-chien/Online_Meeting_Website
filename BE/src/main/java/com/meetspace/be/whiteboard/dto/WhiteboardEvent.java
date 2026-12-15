package com.meetspace.be.whiteboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WhiteboardEvent {
    private String type; // ADD, UNDO, CLEAR
    private WhiteboardElement element;
    private String elementId;
    private String senderId;
    private String senderName;
    private Long timestamp;
}
