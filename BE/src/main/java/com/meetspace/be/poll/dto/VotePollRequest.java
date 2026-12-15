package com.meetspace.be.poll.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VotePollRequest {

    @NotBlank(message = "Voter ID is required")
    private String voterId;

    @NotEmpty(message = "At least one option must be selected")
    private List<String> optionIds;
}
