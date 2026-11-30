
package com.zidio.keystones.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.zidio.keystones.entity.Technician;
import com.zidio.keystones.service.TechnicianService;

import org.springframework.security.access.prepost.PreAuthorize;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/technician")
@RequiredArgsConstructor
public class TechnicianController {

    private final TechnicianService technicianService;

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('CREATE_USER')")
    @PostMapping("/create")
    public ResponseEntity<Technician> createTechnician(
            @RequestBody Technician technician) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(technicianService.createTechnician(technician));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_USER')")
    @GetMapping("/getTechnician/{id}")
    public ResponseEntity<Technician> getTechnician(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                technicianService.getTechnician(id));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_USER') or hasAuthority('VIEW_WO') or hasAuthority('ASSIGN_WO')")
    @GetMapping("/all")
    public ResponseEntity<List<Technician>> getAllTechnician() {

        return ResponseEntity.ok(
                technicianService.getAllTechnician());
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('UPDATE_USER')")
    @PutMapping("/update/{id}")
    public ResponseEntity<Technician> update(
            @PathVariable Long id,
            @RequestBody Technician technician) {

        return ResponseEntity.ok(
                technicianService.updateTechnician(id, technician));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('DELETE_USER')")
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id) {

        technicianService.deleteTechnician(id);

        return ResponseEntity.noContent().build();
    }
}
