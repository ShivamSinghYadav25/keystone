package com.zidio.keystones.entity;

import java.time.LocalDateTime;

import com.zidio.keystones.enums.AvialableStatus;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "technician")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Technician {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String email;
    private String phone;
    private String specialization;
    private String empCode;

    @Enumerated(EnumType.STRING)
    private AvialableStatus avialable;

    @Builder.Default
    private boolean active = true;

    private LocalDateTime createdAt;

    private String city;
    private String state;
    private String zipCode;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
