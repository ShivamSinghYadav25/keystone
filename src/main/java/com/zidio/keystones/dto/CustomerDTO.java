
package com.zidio.keystones.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerDTO {

    private Long id;
    private String customerEmail;
    private String customerPhone;
    private String address;
    private String contactPerson;
    private boolean active;
}
