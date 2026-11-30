package com.zidio.keystones.dto;

import java.time.LocalDateTime;

import com.zidio.keystones.enums.WorkStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrderHistoryDTO {

    private Long id;
    private Long workOrderId;
    private String workOrderTitle;
    private WorkStatus fromStatus;
    private WorkStatus toStatus;
    private String changedBy;
    private LocalDateTime changedAt;
    private String note;
}
