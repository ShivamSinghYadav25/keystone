package com.zidio.keystones.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.zidio.keystones.entity.WorkOrderHistory;

@Repository
public interface WorkOrderHistoryRepository
        extends JpaRepository<WorkOrderHistory, Long> {

    List<WorkOrderHistory> findByWorkOrderIdOrderByChangedAtAsc(Long workOrderId);

    List<WorkOrderHistory> findAllByOrderByChangedAtDesc();

    void deleteByWorkOrderId(Long workOrderId);
}
