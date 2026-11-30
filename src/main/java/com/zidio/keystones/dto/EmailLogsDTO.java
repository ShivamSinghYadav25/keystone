package com.zidio.keystones.dto;

	
import lombok.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmailLogsDTO {
    private String recipientMail;
    private String subject;
    private String body;
    private boolean sentStatus;
	
	
}
