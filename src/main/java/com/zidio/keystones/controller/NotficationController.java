package com.zidio.keystones.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.zidio.keystones.dto.NotificationDTO;
import com.zidio.keystones.service.NotificationService;

import org.springframework.security.access.prepost.PreAuthorize;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotficationController {

    private final NotificationService notificationService;

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('SEND_NOTIFICATION')")
    @PostMapping("/send")
    public ResponseEntity<String> sendNotification(
            @RequestBody NotificationDTO notification) {

        notificationService.notification(notification);

        return ResponseEntity.ok("Notification sent successfully");
    }
}