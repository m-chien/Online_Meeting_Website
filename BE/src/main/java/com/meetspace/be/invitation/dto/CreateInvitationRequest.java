package com.meetspace.be.invitation.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateInvitationRequest {

    @NotBlank(message = "Invitee email is required")
    @Email(message = "Must be a valid email address")
    @Size(max = 150, message = "Email cannot exceed 150 characters")
    private String inviteeEmail;
}

