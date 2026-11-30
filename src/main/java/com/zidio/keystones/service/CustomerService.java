
package com.zidio.keystones.service;

import java.util.List;

import com.zidio.keystones.dto.CustomerDTO;

public interface CustomerService {

    CustomerDTO createCustomer(CustomerDTO customer);

    CustomerDTO updateCustomer(Long id, CustomerDTO customer);

    CustomerDTO getCustomer(Long id);

    List<CustomerDTO> getAllCustomer();

    void deleteCustomer(Long id);
}
