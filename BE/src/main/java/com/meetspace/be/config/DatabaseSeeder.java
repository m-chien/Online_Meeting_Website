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

    private static final String DEFAULT_ADMIN_EMAIL = "ttuankhanh4@gmail.com";
    private static final String DEFAULT_ADMIN_PASSWORD = "123456";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(final String... args) {
        final boolean databaseWasEmpty = userRepository.count() == 0;
        seedDefaultAdmin();

        if (databaseWasEmpty) {
            log.info("Seeding default demo user into MongoDB (no sample meetings)...");
            userRepository.findByEmail("sarah@meetspace.io").orElseGet(() ->
                    userRepository.save(AppUser.builder()
                            .fullName("Sarah Chen")
                            .email("sarah@meetspace.io")
                            .passwordHash(passwordEncoder.encode("Password123!"))
                            .avatarUrl("https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80")
                            .enabled(true)
                            .build())
            );
        }
    }

    private void seedDefaultAdmin() {
        final AppUser existingAdmin = userRepository.findByEmail(DEFAULT_ADMIN_EMAIL).orElse(null);
        if (existingAdmin != null) {
            if (existingAdmin.getAccountRole() != AccountRole.ADMIN) {
                log.warn("Default admin email is already used by a non-admin account; leaving the existing account unchanged.");
            } else {
                log.info("Default admin account already exists; skipping creation.");
            }
            return;
        }

        userRepository.save(AppUser.builder()
                .fullName("System Administrator")
                .email(DEFAULT_ADMIN_EMAIL)
                .passwordHash(passwordEncoder.encode(DEFAULT_ADMIN_PASSWORD))
                .accountRole(AccountRole.ADMIN)
                .enabled(true)
                .build());
        log.info("Default admin account created.");
    }
}
