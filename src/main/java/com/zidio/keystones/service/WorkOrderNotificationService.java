package com.zidio.keystones.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.zidio.keystones.dto.EmailLogsDTO;

import lombok.RequiredArgsConstructor;

/**
 * Sends work-order lifecycle notifications in their own transaction so a mail
 * or mail-log failure can never roll back the work order change.
 */
@Service
@RequiredArgsConstructor
public class WorkOrderNotificationService {

    private static final Logger log =
            LoggerFactory.getLogger(WorkOrderNotificationService.class);

    private final EmailService emailService;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notifyQuietly(String recipient, String subject, String body) {

        if (recipient == null || recipient.isBlank()) {
            return;
        }

        try {
            EmailLogsDTO mail = new EmailLogsDTO();
            mail.setRecipientMail(recipient);
            mail.setSubject(subject);
            mail.setBody(body);

            emailService.notify(mail);

        } catch (Exception ex) {
            log.warn("Work order notification to {} failed: {}",
                    recipient, ex.getMessage());
        }
    }
}
