package com.zidio.keystones.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.zidio.keystones.dto.DashboardStatsDTO;
import com.zidio.keystones.dto.WorkOrderAssignDTO;
import com.zidio.keystones.dto.WorkOrderHistoryDTO;
import com.zidio.keystones.dto.WorkOrderRequestDTO;
import com.zidio.keystones.dto.WorkOrderResponseDTO;
import com.zidio.keystones.dto.WorkOrderStatusUpdateDTO;
import com.zidio.keystones.enums.Priority;
import com.zidio.keystones.enums.WorkStatus;
import com.zidio.keystones.service.WorkOrderService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/work-orders")
@RequiredArgsConstructor
public class WorkOrderController {

    private final WorkOrderService workOrderService;

    // ================= CREATE =================

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('CREATE_WO') "
            + "or hasAuthority('REQUEST_RAISE')")
    @PostMapping
    public ResponseEntity<WorkOrderResponseDTO> create(
            @Valid @RequestBody WorkOrderRequestDTO request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workOrderService.create(request));
    }

    // ================= READ =================

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_WO') "
            + "or hasAuthority('VIEW_OWN_REQUEST')")
    @GetMapping
    public ResponseEntity<List<WorkOrderResponseDTO>> getAll(
            @RequestParam(required = false) WorkStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) Long technicianId,
            @RequestParam(required = false) Long customerId) {

        return ResponseEntity.ok(workOrderService.getAll(
                status, priority, technicianId, customerId));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_WO') "
            + "or hasAuthority('VIEW_OWN_REQUEST')")
    @GetMapping("/{id}")
    public ResponseEntity<WorkOrderResponseDTO> getById(
            @PathVariable Long id) {

        return ResponseEntity.ok(workOrderService.getById(id));
    }

    // ================= UPDATE =================

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('UPDATE_WO')")
    @PutMapping("/{id}")
    public ResponseEntity<WorkOrderResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderRequestDTO request) {

        return ResponseEntity.ok(workOrderService.update(id, request));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('ASSIGN_WO')")
    @PatchMapping("/{id}/assign")
    public ResponseEntity<WorkOrderResponseDTO> assign(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderAssignDTO request) {

        return ResponseEntity.ok(workOrderService.assign(id, request));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAnyAuthority('UPDATE_WO','START_WORK',"
            + "'HOLD_WORK','RESUME_WORK','COMPLETE_WORK','CLOSE_WO','CANCEL_WO')")
    @PatchMapping("/{id}/status")
    public ResponseEntity<WorkOrderResponseDTO> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderStatusUpdateDTO request) {

        return ResponseEntity.ok(workOrderService.updateStatus(id, request));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('DELETE_WO')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {

        workOrderService.delete(id);

        return ResponseEntity.noContent().build();
    }

    // ================= HISTORY =================

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_WO') "
            + "or hasAuthority('VIEW_OWN_REQUEST')")
    @GetMapping("/{id}/history")
    public ResponseEntity<List<WorkOrderHistoryDTO>> getHistory(
            @PathVariable Long id) {

        return ResponseEntity.ok(workOrderService.getHistory(id));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_WO')")
    @GetMapping("/history")
    public ResponseEntity<List<WorkOrderHistoryDTO>> getGlobalHistory() {

        return ResponseEntity.ok(workOrderService.getAllHistory());
    }

    // ================= DASHBOARD =================

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_DASHBOARD') "
            + "or hasAuthority('VIEW_WO')")
    @GetMapping("/dashboard/stats")
    public ResponseEntity<DashboardStatsDTO> getDashboardStats() {

        return ResponseEntity.ok(workOrderService.getDashboardStats());
    }

    // ================= CUSTOMER SELF PROFILE =================

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_OWN_REQUEST') "
            + "or hasAuthority('VIEW_CUSTOMER')")
    @GetMapping("/my-customer")
    public ResponseEntity<Object> getMyCustomer() {

        return ResponseEntity.ok(workOrderService.getMyCustomerProfile());
    }
}
