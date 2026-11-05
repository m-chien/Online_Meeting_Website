package com.meetspace.be.config;

import com.meetspace.be.chat.entity.MeetingMessage;
import com.meetspace.be.chat.repository.MessageRepository;
import com.meetspace.be.common.enums.*;
import com.meetspace.be.invitation.entity.MeetingInvitation;
import com.meetspace.be.invitation.repository.InvitationRepository;
import com.meetspace.be.meeting.entity.Meeting;
import com.meetspace.be.meeting.repository.MeetingRepository;
import com.meetspace.be.participant.entity.MeetingParticipant;
import com.meetspace.be.participant.repository.ParticipantRepository;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;
    private final ParticipantRepository participantRepository;
    private final MessageRepository messageRepository;
    private final InvitationRepository invitationRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(final String... args) {
        if (userRepository.count() > 0 && meetingRepository.count() > 0) {
            log.info("Database already contains data, skipping seeder.");
            return;
        }

        log.info("Seeding initial rich data into MongoDB...");

        final String defaultPassword = passwordEncoder.encode("Password123!");

        // 1. Seed Users
        final AppUser alex = userRepository.findByEmail("alex@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Alex Rivera")
                        .email("alex@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.ADMIN)
                        .enabled(true)
                        .build())
        );

        final AppUser sarah = userRepository.findByEmail("sarah@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Sarah Chen")
                        .email("sarah@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.USER)
                        .enabled(true)
                        .build())
        );

        final AppUser jordan = userRepository.findByEmail("jordan@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Jordan Lee")
                        .email("jordan@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.USER)
                        .enabled(true)
                        .build())
        );

        final AppUser emma = userRepository.findByEmail("emma@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Emma Watson")
                        .email("emma@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.USER)
                        .enabled(true)
                        .build())
        );

        final AppUser michael = userRepository.findByEmail("michael@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Michael Scott")
                        .email("michael@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.USER)
                        .enabled(true)
                        .build())
        );

        // 2. Seed Meetings
        final Instant now = Instant.now();

        // 2.1 Live Meeting
        final Meeting liveMeeting = meetingRepository.findByMeetingCode("msp-sprint-sync").orElseGet(() ->
                meetingRepository.save(Meeting.builder()
                        .meetingCode("msp-sprint-sync")
                        .title("Design Review & Architecture Sync")
                        .description("Bi-weekly deep dive on Next.js 16 UI components and MongoDB transaction model.")
                        .meetingType(MeetingType.INSTANT)
                        .status(MeetingStatus.LIVE)
                        .visibility(MeetingVisibility.LINK_ACCESS)
                        .allowChat(true)
                        .allowGuest(true)
                        .allowScreenShare(true)
                        .waitingRoomEnabled(false)
                        .startedAt(now.minus(42, ChronoUnit.MINUTES))
                        .host(alex)
                        .build())
        );

        // 2.2 Scheduled Meetings
        meetingRepository.findByMeetingCode("msp-weekly-roadmap").orElseGet(() ->
                meetingRepository.save(Meeting.builder()
                        .meetingCode("msp-weekly-roadmap")
                        .title("Weekly Product Roadmap Review")
                        .description("Q4 milestones assessment with cross-functional leadership.")
                        .meetingType(MeetingType.SCHEDULED)
                        .status(MeetingStatus.SCHEDULED)
                        .visibility(MeetingVisibility.LINK_ACCESS)
                        .allowChat(true)
                        .allowGuest(false)
                        .allowScreenShare(true)
                        .waitingRoomEnabled(true)
                        .scheduledStartAt(now.plus(1, ChronoUnit.DAYS).truncatedTo(ChronoUnit.HOURS))
                        .scheduledEndAt(now.plus(1, ChronoUnit.DAYS).plus(1, ChronoUnit.HOURS).truncatedTo(ChronoUnit.HOURS))
                        .host(sarah)
                        .build())
        );

        meetingRepository.findByMeetingCode("msp-client-fintech").orElseGet(() ->
                meetingRepository.save(Meeting.builder()
                        .meetingCode("msp-client-fintech")
                        .title("Client Demo — FinTech Enterprise Suite")
                        .description("Live showcase of real-time multi-peer video conferencing and encrypted messaging.")
                        .meetingType(MeetingType.SCHEDULED)
                        .status(MeetingStatus.SCHEDULED)
                        .visibility(MeetingVisibility.LINK_ACCESS)
                        .allowChat(true)
                        .allowGuest(true)
                        .allowScreenShare(true)
                        .waitingRoomEnabled(false)
                        .scheduledStartAt(now.plus(2, ChronoUnit.DAYS).truncatedTo(ChronoUnit.HOURS))
                        .scheduledEndAt(now.plus(2, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS).truncatedTo(ChronoUnit.HOURS))
                        .host(alex)
                        .build())
        );

        // 2.3 Ended Past Meeting
        meetingRepository.findByMeetingCode("msp-quarterly-review").orElseGet(() ->
                meetingRepository.save(Meeting.builder()
                        .meetingCode("msp-quarterly-review")
                        .title("Q4 Growth & OKR Retrospective")
                        .description("Final quarterly retro and KPI achievement review.")
                        .meetingType(MeetingType.SCHEDULED)
                        .status(MeetingStatus.ENDED)
                        .visibility(MeetingVisibility.LINK_ACCESS)
                        .startedAt(now.minus(2, ChronoUnit.DAYS))
                        .endedAt(now.minus(2, ChronoUnit.DAYS).plus(1, ChronoUnit.HOURS))
                        .host(michael)
                        .build())
        );

        // 3. Seed Participants in the Live Meeting
        final MeetingParticipant pAlex = participantRepository.save(MeetingParticipant.builder()
                .meeting(liveMeeting)
                .user(alex)
                .displayName("Alex Rivera (Host)")
                .email(alex.getEmail())
                .role(ParticipantRole.HOST)
                .status(ParticipantStatus.JOINED)
                .joinedAt(now.minus(42, ChronoUnit.MINUTES))
                .build());

        final MeetingParticipant pSarah = participantRepository.save(MeetingParticipant.builder()
                .meeting(liveMeeting)
                .user(sarah)
                .displayName("Sarah Chen")
                .email(sarah.getEmail())
                .role(ParticipantRole.CO_HOST)
                .status(ParticipantStatus.JOINED)
                .joinedAt(now.minus(40, ChronoUnit.MINUTES))
                .build());

        final MeetingParticipant pJordan = participantRepository.save(MeetingParticipant.builder()
                .meeting(liveMeeting)
                .user(jordan)
                .displayName("Jordan Lee")
                .email(jordan.getEmail())
                .role(ParticipantRole.PARTICIPANT)
                .status(ParticipantStatus.JOINED)
                .joinedAt(now.minus(35, ChronoUnit.MINUTES))
                .build());

        final MeetingParticipant pEmma = participantRepository.save(MeetingParticipant.builder()
                .meeting(liveMeeting)
                .user(emma)
                .displayName("Emma Watson")
                .email(emma.getEmail())
                .role(ParticipantRole.PARTICIPANT)
                .status(ParticipantStatus.JOINED)
                .joinedAt(now.minus(20, ChronoUnit.MINUTES))
                .build());

        // 4. Seed Messages in Live Meeting
        messageRepository.save(MeetingMessage.builder()
                .meeting(liveMeeting)
                .sender(pAlex)
                .content("Welcome everyone to the Design Review! The screen sharing is up.")
                .sentAt(now.minus(30, ChronoUnit.MINUTES))
                .build());

        messageRepository.save(MeetingMessage.builder()
                .meeting(liveMeeting)
                .sender(pSarah)
                .content("The new shadcn components in Next.js 16 look super crisp!")
                .sentAt(now.minus(25, ChronoUnit.MINUTES))
                .build());

        messageRepository.save(MeetingMessage.builder()
                .meeting(liveMeeting)
                .sender(pJordan)
                .content("I verified the MongoDB queries, aggregation pipeline runs under 5ms.")
                .sentAt(now.minus(15, ChronoUnit.MINUTES))
                .build());

        messageRepository.save(MeetingMessage.builder()
                .meeting(liveMeeting)
                .sender(pEmma)
                .content("Audio and video quality are remarkably clear. Loving the Midnight Navy theme.")
                .sentAt(now.minus(5, ChronoUnit.MINUTES))
                .build());

        // 5. Seed Meeting Invitation
        invitationRepository.save(MeetingInvitation.builder()
                .meeting(liveMeeting)
                .inviter(alex)
                .invitee(michael)
                .inviteeEmail("michael@meetspace.io")
                .invitationTokenHash("seed_sample_hash_token_123")
                .status(InvitationStatus.ACCEPTED)
                .expiresAt(now.plus(48, ChronoUnit.HOURS))
                .build());

        log.info("MongoDB sample data seeded successfully with {} users, {} meetings, {} participants, {} messages.",
                userRepository.count(), meetingRepository.count(), participantRepository.count(), messageRepository.count());
    }
}
