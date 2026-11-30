
package com.zidio.keystones.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.zidio.keystones.dto.AuthResponseDTO;
import com.zidio.keystones.dto.ForgotPasswordDTO;
import com.zidio.keystones.dto.LoginRequestDTO;
import com.zidio.keystones.dto.RegisterRequestDTO;
import com.zidio.keystones.dto.ResetPasswordDTO;
import com.zidio.keystones.dto.UpdateUserRoleDTO;
import com.zidio.keystones.dto.UserDTO;
import com.zidio.keystones.service.UserAuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/user_auth")
@RequiredArgsConstructor
public class UserAuthController {

    private final UserAuthService userService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponseDTO> register(
            @Valid @RequestBody RegisterRequestDTO register) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(userService.register(register));
    }

    @PostMapping("/login")
    public ResponseEntity<String> login(
            @Valid @RequestBody LoginRequestDTO login) {

        String token = userService.login(login);

        return ResponseEntity.ok(token);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @Valid @RequestBody ForgotPasswordDTO forgotPassword) {

        userService.forgotPassword(forgotPassword);

        return ResponseEntity.ok(
                "If the account exists, a password reset link will be sent to the registered email.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(
            @Valid @RequestBody ResetPasswordDTO resetPassword) {

        userService.resetPassword(resetPassword);

        return ResponseEntity.ok("Password reset successful");
    }

    @PostMapping("/logout")
    public ResponseEntity<String> logout(
            HttpServletRequest request) {

        String authHeader = request.getHeader("Authorization");

        return ResponseEntity.ok(userService.logout(authHeader));
    }

    /**
     * Authenticated user profile used by the React app to hydrate RBAC state.
     */
    @GetMapping("/me")
    public ResponseEntity<UserDTO> me() {

        return ResponseEntity.ok(userService.getCurrentUser());
    }

    /**
     * Admin only: list every registered account.
     */
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_USER')")
    @GetMapping("/users")
    public ResponseEntity<List<UserDTO>> getUsers() {

        return ResponseEntity.ok(userService.getAllUsers());
    }

    /**
     * Admin only: promote / change the role of an account.
     */
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('UPDATE_USER')")
    @PatchMapping("/users/{id}/role")
    public ResponseEntity<UserDTO> updateUserRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleDTO updateUserRole) {

        return ResponseEntity.ok(
                userService.updateUserRole(id, updateUserRole.getRole()));
    }
}
