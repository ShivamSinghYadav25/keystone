package com.zidio.keystones.dto;

import java.time.LocalDateTime;

import com.zidio.keystones.enums.Priority;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrderRequestDTO {

    @NotBlank(message = "Title is required")
    private String title;

    private String description;

    @NotNull(message = "Priority is required")
    private Priority priority;

    @NotNull(message = "Customer is required")
    private Long customerId;

    @NotNull(message = "Site is required")
    private Long siteId;

    private Long technicianId;

    private LocalDateTime slaDueDate;
}
