package com.meetspace.be.poll.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreatePollRequest {

    @NotBlank(message = "Question is required")
    @Size(max = 300, message = "Question cannot exceed 300 characters")
    private String question;

    @NotEmpty(message = "At least two options are required")
    @Size(min = 2, max = 8, message = "A poll must have between 2 and 8 options")
    private List<String> options;

    @Builder.Default
    private boolean allowMultiple = false;

    private String createdById;

    private String createdByName;
}
