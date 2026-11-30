
package com.zidio.keystones.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.access.prepost.PreAuthorize;

import com.zidio.keystones.dto.CustomerDTO;
import com.zidio.keystones.service.CustomerService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    // Create customer
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('CREATE_CUSTOMER')")
    @PostMapping("/create")
    public ResponseEntity<CustomerDTO> createCustomer(
            @RequestBody CustomerDTO customer) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(customerService.createCustomer(customer));
    }

    // Update customer
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('UPDATE_CUSTOMER')")
    @PutMapping("/update/{id}")
    public ResponseEntity<CustomerDTO> updateCustomer(
            @PathVariable Long id,
            @RequestBody CustomerDTO customer) {

        return ResponseEntity.ok(
                customerService.updateCustomer(id, customer));
    }

    // Get customer by ID
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_CUSTOMER')")
    @GetMapping("/getCus/{id}")
    public ResponseEntity<CustomerDTO> getCustomer(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                customerService.getCustomer(id));
    }

    // Get all customers
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_CUSTOMER')")
    @GetMapping
    public ResponseEntity<List<CustomerDTO>> getAllCustomer() {

        return ResponseEntity.ok(
                customerService.getAllCustomer());
    }

    // Delete customer
    @PreAuthorize("hasRole('ADMIN') or hasAuthority('DELETE_CUSTOMER')")
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteCustomer(
            @PathVariable Long id) {

        customerService.deleteCustomer(id);

        return ResponseEntity.noContent().build();
    }
}
