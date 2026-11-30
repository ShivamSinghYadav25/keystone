package com.zidio.keystones.dto;

import com.zidio.keystones.enums.Role;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateUserRoleDTO {

    @NotNull(message = "Role is required")
    private Role role;
}
