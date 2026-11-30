
package com.zidio.keystones.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Comparator;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.zidio.keystones.dto.AuthResponseDTO;
import com.zidio.keystones.dto.ForgotPasswordDTO;
import com.zidio.keystones.dto.LoginRequestDTO;
import com.zidio.keystones.dto.RegisterRequestDTO;
import com.zidio.keystones.dto.ResetPasswordDTO;
import com.zidio.keystones.dto.UserDTO;
import com.zidio.keystones.entity.UserAuth;
import com.zidio.keystones.enums.Permission;
import com.zidio.keystones.enums.Role;
import com.zidio.keystones.repository.UserAuthRepo;
import com.zidio.keystones.security.JWTTokenUtil;
import com.zidio.keystones.security.RoleBasedPermission;
import com.zidio.keystones.security.SecurityUtils;
import com.zidio.keystones.security.TokenKillService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserAuthService {

    private final UserAuthRepo repo;
    private final PasswordEncoder passwordEncoder;
    private final JWTTokenUtil jwtUtil;
    private final EmailService emailService;
    private final TokenKillService tokenKillService;

    private static final long RESET_TOKEN_EXPIRY = 10 * 60 * 1000;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    // ================= REGISTER =================

    @Transactional
    public AuthResponseDTO register(RegisterRequestDTO register) {

        String email = register.getEmail().trim().toLowerCase();

        Optional<UserAuth> existingUser = repo.findByEmail(email);

        if (existingUser.isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "User already exists"
            );
        }

        UserAuth user = new UserAuth();

        user.setFirstName(register.getFirstName().trim());
        user.setLastName(register.getLastName().trim());
        user.setEmail(email);

        user.setPassword(
                passwordEncoder.encode(register.getPassword())
        );

        user.setPhone(register.getPhone());

        // Never trust a role supplied by public registration.
        user.setRole(Role.CUSTOMER);

        UserAuth savedUser = repo.save(user);

        String token = jwtUtil.generateToken(savedUser);

        return new AuthResponseDTO(
                token,
                "User registered successfully"
        );
    }

    // ================= LOGIN =================

    public String login(LoginRequestDTO login) {

        String email = login.getEmail().trim().toLowerCase();

        UserAuth user = repo.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        if (!passwordEncoder.matches(
                login.getPassword(),
                user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        return jwtUtil.generateToken(user);
    }

    // ================= FORGOT PASSWORD =================

    @Transactional
    public void forgotPassword(ForgotPasswordDTO forgotPassword) {

        String email = forgotPassword.getEmail().trim().toLowerCase();

        Optional<UserAuth> optionalUser = repo.findByEmail(email);

        // Do not reveal whether an account exists.
        if (optionalUser.isEmpty()) {
            return;
        }

        UserAuth user = optionalUser.get();

        // Generate a cryptographically secure random token.
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);

        String rawToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        // Store only the SHA-256 hash in the database.
        String hashedToken = hashToken(rawToken);

        user.setResetToken(hashedToken);

        user.setResetTokenExpiry(
                new Date(System.currentTimeMillis() + RESET_TOKEN_EXPIRY)
        );

        repo.save(user);

        // Frontend page will collect the new password.
        String resetLink = frontendUrl.replaceAll("/+$", "")
                + "/reset-password?token=" + rawToken;

        emailService.sendResetPasswordLink(
                user.getEmail(),
                resetLink
        );
    }

    // ================= RESET PASSWORD =================

    @Transactional
    public void resetPassword(ResetPasswordDTO resetPassword) {

        String rawToken = resetPassword.getToken();

        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reset token is required"
            );
        }

        String hashedToken = hashToken(rawToken);

        UserAuth user = repo.findByResetToken(hashedToken)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid or expired reset token"
                ));

        Date expiry = user.getResetTokenExpiry();

        if (expiry == null || !expiry.after(new Date())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reset password link has expired"
            );
        }

        user.setPassword(
                passwordEncoder.encode(resetPassword.getNewPassword())
        );

        // Make the reset token unusable after successful reset.
        user.setResetToken(null);
        user.setResetTokenExpiry(null);

        repo.save(user);
    }

    // ================= LOGOUT =================

    public String logout(String authHeader) {

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authorization token is missing or invalid"
            );
        }

        // Retained your existing JWT utility method name.
        String token = jwtUtil.exractToken(authHeader);

        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authorization token"
            );
        }

        if (!jwtUtil.validateToken(token)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or expired token"
            );
        }

        if (tokenKillService.isBlockedToken(token)) {
            return "Token already revoked";
        }

        tokenKillService.blackListToken(token);

        return "Logout successful. Token has been revoked.";
    }

    // ================= CURRENT USER (/me) =================

    @Transactional(readOnly = true)
    public UserDTO getCurrentUser() {

        String email = SecurityUtils.currentUserEmail();

        UserAuth user = repo.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        return mapUser(user);
    }

    // ================= LIST USERS (ADMIN) =================

    @Transactional(readOnly = true)
    public List<UserDTO> getAllUsers() {

        return repo.findAll()
                .stream()
                .sorted(Comparator.comparing(UserAuth::getId))
                .map(this::mapUser)
                .toList();
    }

    // ================= ASSIGN ROLE (ADMIN) =================

    @Transactional
    public UserDTO updateUserRole(Long id, Role role) {

        if (role == null) {
            throw new IllegalArgumentException("Role is required");
        }

        UserAuth user = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + id));

        user.setRole(role);

        return mapUser(repo.save(user));
    }

    // ================= ENTITY TO DTO =================

    private UserDTO mapUser(UserAuth user) {

        Set<Permission> permissions = RoleBasedPermission
                .getRoleBasedPermission()
                .getOrDefault(user.getRole(), Set.of());

        return UserDTO.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .permissions(permissions.stream()
                        .map(Enum::name)
                        .collect(Collectors.toCollection(
                                LinkedHashSet::new)))
                .build();
    }

    // ================= TOKEN HASHING =================

    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hash);

        } catch (NoSuchAlgorithmException e) {

            throw new IllegalStateException(
                    "SHA-256 algorithm is unavailable",
                    e
            );
        }
    }
}
