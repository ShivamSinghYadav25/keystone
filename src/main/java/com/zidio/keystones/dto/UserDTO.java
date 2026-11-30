package com.zidio.keystones.dto;

import java.util.Set;

import com.zidio.keystones.enums.Role;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Safe user projection returned by /api/user_auth/me and the admin user list.
 * Never contains the password hash.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDTO {

    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private Role role;
    private Set<String> permissions;
}
