package com.zidio.keystones.dto;

import com.zidio.keystones.enums.WorkStatus;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrderStatusUpdateDTO {

    @NotNull(message = "Target status is required")
    private WorkStatus targetStatus;

    /** Used when the target status is ASSIGNED. */
    private Long technicianId;

    /** Optional status-change reason / comment stored in the audit trail. */
    private String note;
}
