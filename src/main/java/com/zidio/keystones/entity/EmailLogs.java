package com.zidio.keystones.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "email_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmailLogs {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String recipientMail;
    private String subject;

    @Column(length = 2000)
    private String body;

    private boolean sentStatus;

    @Builder.Default
    private LocalDateTime sentAt = LocalDateTime.now();
}
