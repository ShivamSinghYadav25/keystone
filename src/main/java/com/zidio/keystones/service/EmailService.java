
package com.zidio.keystones.service;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import com.zidio.keystones.dto.EmailLogsDTO;
import com.zidio.keystones.entity.EmailLogs;
import com.zidio.keystones.repository.EmailLogRepository;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender sender;
    private final EmailLogRepository emailLogRepo;

    public void sendResetPasswordLink(
            String toMail, String resetLink) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toMail);
        message.setSubject("Reset your Password");

        message.setText(
                "Hello,\n\n"
                + "We received a request to reset your password.\n\n"
                + "Click the link below:\n"
                + resetLink
                + "\n\nThis link will expire in 10 minutes.\n"
                + "If you did not request this, ignore this email."
        );

        sender.send(message);
    }

    public String notify(EmailLogsDTO email) {

        boolean sentStatus = false;

        try {
            MimeMessage message = sender.createMimeMessage();

            MimeMessageHelper helper =
                    new MimeMessageHelper(message, true);

            helper.setTo(email.getRecipientMail());
            helper.setSubject(email.getSubject());
            helper.setText(email.getBody(), true);

            sender.send(message);

            sentStatus = true;

        } catch (MailException | jakarta.mail.MessagingException e) {

            log.error("Email delivery failed for recipient: {}",
                    email.getRecipientMail(), e);
        }

        EmailLogs logs = new EmailLogs(
                null,
                email.getRecipientMail(),
                email.getSubject(),
                email.getBody(),
                sentStatus,
                LocalDateTime.now()
        );

        emailLogRepo.save(logs);

        return sentStatus
                ? "Email sent successfully"
                : "Failed to send email";
    }
}
