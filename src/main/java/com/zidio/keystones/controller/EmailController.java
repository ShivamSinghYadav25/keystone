
package com.zidio.keystones.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.zidio.keystones.dto.EmailLogsDTO;
import com.zidio.keystones.service.EmailService;

import org.springframework.security.access.prepost.PreAuthorize;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/email")
@RequiredArgsConstructor
public class EmailController {

    private final EmailService emailService;

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('SEND_NOTIFICATION')")
    @PostMapping("/notify")
    public ResponseEntity<String> notification(
            @RequestBody EmailLogsDTO emailLog) {

        String result = emailService.notify(emailLog);

        return ResponseEntity.ok(result);
    }
}
