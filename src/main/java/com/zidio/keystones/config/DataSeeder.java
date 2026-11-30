package com.zidio.keystones.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.zidio.keystones.entity.UserAuth;
import com.zidio.keystones.enums.Role;
import com.zidio.keystones.repository.UserAuthRepo;

import lombok.RequiredArgsConstructor;

/**
 * Seeds a default administrator the first time the application starts against
 * an empty user table, so the system can be logged into immediately.
 *
 * Default credentials: admin@keystones.com / Admin@1234
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    public static final String ADMIN_EMAIL = "admin@keystones.com";
    public static final String ADMIN_PASSWORD = "Admin@1234";

    private final UserAuthRepo userAuthRepo;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {

        if (userAuthRepo.count() > 0) {
            return;
        }

        UserAuth admin = UserAuth.builder()
                .firstName("System")
                .lastName("Administrator")
                .email(ADMIN_EMAIL)
                .password(passwordEncoder.encode(ADMIN_PASSWORD))
                .phone("0000000000")
                .role(Role.ADMIN)
                .build();

        userAuthRepo.save(admin);

        log.info("Seeded default admin account: {}", ADMIN_EMAIL);
    }
}
