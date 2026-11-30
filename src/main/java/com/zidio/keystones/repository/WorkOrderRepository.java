package com.zidio.keystones.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.zidio.keystones.entity.WorkOrder;
import com.zidio.keystones.enums.WorkStatus;

@Repository
public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {

    List<WorkOrder> findByCustomerId(Long customerId);

    List<WorkOrder> findBySiteId(Long siteId);

    List<WorkOrder> findByTechnicianId(Long technicianId);

    List<WorkOrder> findByWorkStatus(WorkStatus status);

    List<WorkOrder> findAllByOrderByCreatedAtDesc();

    List<WorkOrder> findByTechnicianIdAndWorkStatusIn(
            Long technicianId, List<WorkStatus> statuses);

    long countByWorkStatus(WorkStatus status);

    long countByCustomerId(Long customerId);

    long countByTechnicianIdAndWorkStatusIn(
            Long technicianId, List<WorkStatus> statuses);
}
