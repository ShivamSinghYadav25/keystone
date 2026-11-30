
package com.zidio.keystones.entity;

import java.time.LocalDateTime;

import com.zidio.keystones.enums.Priority;
import com.zidio.keystones.enums.WorkStatus;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "work_order")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 5000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_status", nullable = false)
    private WorkStatus workStatus;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "site_id", nullable = false)
    private Long siteId;

    @Column(name = "technician_id")
    private Long technicianId;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "sla_due_date")
    private LocalDateTime slaDueDate;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
