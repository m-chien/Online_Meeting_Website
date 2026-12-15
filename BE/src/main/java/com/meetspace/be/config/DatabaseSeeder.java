package com.meetspace.be.config;

import com.meetspace.be.common.enums.AccountRole;
import com.meetspace.be.user.entity.AppUser;
import com.meetspace.be.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(final String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already contains users, skipping seeder.");
            return;
        }

        log.info("Seeding default demo accounts into MongoDB (no sample meetings)...");

        final String defaultPassword = passwordEncoder.encode("Password123!");

        userRepository.findByEmail("alex@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Alex Rivera")
                        .email("alex@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.ADMIN)
                        .enabled(true)
                        .build())
        );

        userRepository.findByEmail("sarah@meetspace.io").orElseGet(() ->
                userRepository.save(AppUser.builder()
                        .fullName("Sarah Chen")
                        .email("sarah@meetspace.io")
                        .passwordHash(defaultPassword)
                        .avatarUrl("https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80")
                        .accountRole(AccountRole.USER)
                        .enabled(true)
                        .build())
        );
    }
}
