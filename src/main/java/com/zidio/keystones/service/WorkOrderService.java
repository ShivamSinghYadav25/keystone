package com.zidio.keystones.service;

import java.util.List;

import com.zidio.keystones.dto.DashboardStatsDTO;
import com.zidio.keystones.dto.WorkOrderAssignDTO;
import com.zidio.keystones.dto.WorkOrderHistoryDTO;
import com.zidio.keystones.dto.WorkOrderRequestDTO;
import com.zidio.keystones.dto.WorkOrderResponseDTO;
import com.zidio.keystones.dto.WorkOrderStatusUpdateDTO;
import com.zidio.keystones.enums.Priority;
import com.zidio.keystones.enums.WorkStatus;

public interface WorkOrderService {

    WorkOrderResponseDTO create(WorkOrderRequestDTO request);

    List<WorkOrderResponseDTO> getAll(
            WorkStatus status,
            Priority priority,
            Long technicianId,
            Long customerId);

    WorkOrderResponseDTO getById(Long id);

    WorkOrderResponseDTO update(Long id, WorkOrderRequestDTO request);

    WorkOrderResponseDTO assign(Long id, WorkOrderAssignDTO request);

    WorkOrderResponseDTO updateStatus(Long id, WorkOrderStatusUpdateDTO request);

    void delete(Long id);

    List<WorkOrderHistoryDTO> getHistory(Long workOrderId);

    List<WorkOrderHistoryDTO> getAllHistory();

    DashboardStatsDTO getDashboardStats();

    /** Customer profile of the signed-in CUSTOMER user (null for other roles). */
    Object getMyCustomerProfile();
}
