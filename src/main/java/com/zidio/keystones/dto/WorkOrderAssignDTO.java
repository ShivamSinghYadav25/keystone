package com.zidio.keystones.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrderAssignDTO {

    @NotNull(message = "Technician is required")
    private Long technicianId;

    private String note;
}
