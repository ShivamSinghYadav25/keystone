package com.zidio.keystones.dto;

import java.time.LocalDateTime;

import com.zidio.keystones.enums.Priority;
import com.zidio.keystones.enums.WorkStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Enriched work order projection: every WorkOrder column plus display names
 * so the frontend never needs follow-up N+1 requests.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrderResponseDTO {

    private Long id;
    private String title;
    private String description;
    private Priority priority;
    private WorkStatus workStatus;
    private Long customerId;
    private Long siteId;
    private Long technicianId;
    private LocalDateTime createdAt;
    private LocalDateTime slaDueDate;
    private LocalDateTime updatedAt;

    // Enriched display fields
    private String customerContactPerson;
    private String customerEmail;
    private String siteName;
    private String technicianName;
    private String technicianEmpCode;
}
