package com.zidio.keystones.service;

import java.time.LocalDateTime;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.zidio.keystones.dto.EmailLogsDTO;
import com.zidio.keystones.dto.NotificationDTO;
import com.zidio.keystones.entity.Notification;
import com.zidio.keystones.repository.NotificationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepo;
    private final EmailService emailService;

    @Transactional
    public void notification(NotificationDTO dto) {

    	Set<String> recipients = dto.getRecipientEmails();
    	
        if (recipients == null || recipients.isEmpty()) {
            throw new IllegalArgumentException(
                "Recipient email is required"
            );
        }

        for (String email : recipients) {

            EmailLogsDTO mail = new EmailLogsDTO();
            mail.setRecipientMail(email);
            mail.setSubject(dto.getSubject());
            mail.setBody(dto.getMessage());

            String result = emailService.notify(mail);

            if (!"Email sent successfully".equals(result)) {
                throw new IllegalStateException(
                    "Failed to send notification to " + email
                );
            }

            Notification notification = new Notification();

            notification.setRecipientEmail(email);
            notification.setSubject(dto.getSubject());
            notification.setMessage(dto.getMessage());
            notification.setEventType(dto.getEventType());
            notification.setSentAt(LocalDateTime.now());

            notificationRepo.save(notification);
        }
    }
}