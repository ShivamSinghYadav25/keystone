
package com.zidio.keystones.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.zidio.keystones.dto.CustomerDTO;
import com.zidio.keystones.entity.Customer;
import com.zidio.keystones.repository.CustomerRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepo;

    // CREATE CUSTOMER
    @Override
    public CustomerDTO createCustomer(CustomerDTO dto) {

        String email = dto.getCustomerEmail().trim().toLowerCase();
        String phone = dto.getCustomerPhone().trim();

        if (customerRepo.existsByUserEmail(email)) {
            throw new IllegalArgumentException(
                    "Customer email already exists");
        }

        if (customerRepo.existsByPhone(phone)) {
            throw new IllegalArgumentException(
                    "Customer phone already exists");
        }

        Customer customer = new Customer();

        customer.setUserEmail(email);
        customer.setPhone(phone);
        customer.setAddress(dto.getAddress());
        customer.setContactPerson(dto.getContactPerson());
        customer.setActive(true);
        customer.setCreatedAt(LocalDateTime.now());

        Customer savedCustomer = customerRepo.save(customer);

        return mapDTO(savedCustomer);
    }

    // UPDATE CUSTOMER
    @Override
    public CustomerDTO updateCustomer(Long id, CustomerDTO dto) {

        Customer customer = customerRepo.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        String phone = dto.getCustomerPhone().trim();

        // Check phone only if it has changed
        if (!phone.equals(customer.getPhone())
                && customerRepo.existsByPhone(phone)) {

            throw new IllegalArgumentException(
                    "Phone number already exists");
        }

        customer.setPhone(phone);
        customer.setAddress(dto.getAddress());
        customer.setContactPerson(dto.getContactPerson());

        Customer updatedCustomer = customerRepo.save(customer);

        return mapDTO(updatedCustomer);
    }

    // GET CUSTOMER BY ID
    @Override
    @Transactional(readOnly = true)
    public CustomerDTO getCustomer(Long id) {

        Customer customer = customerRepo.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        return mapDTO(customer);
    }

    // GET ALL CUSTOMERS
    @Override
    @Transactional(readOnly = true)
    public List<CustomerDTO> getAllCustomer() {

        return customerRepo.findAll()
                .stream()
                .map(this::mapDTO)
                .toList();
    }

    // DELETE CUSTOMER
    @Override
    public void deleteCustomer(Long id) {

        Customer customer = customerRepo.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        customerRepo.delete(customer);
    }

    // ENTITY TO DTO MAPPING
    private CustomerDTO mapDTO(Customer customer) {

        return CustomerDTO.builder()
                .id(customer.getId())
                .customerEmail(customer.getUserEmail())
                .customerPhone(customer.getPhone())
                .address(customer.getAddress())
                .contactPerson(customer.getContactPerson())
                .active(customer.isActive())
                .build();
    }
}
