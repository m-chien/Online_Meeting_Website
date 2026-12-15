package com.meetspace.be.poll.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PollEvent {
    private String type; // CREATED, UPDATED, CLOSED
    private PollResponse poll;
}
