
package com.zidio.keystones.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.zidio.keystones.entity.Technician;
import com.zidio.keystones.repository.TechnicianRepository;


import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class TechnicianServiceImpl implements TechnicianService {

    private final TechnicianRepository technicianRepo;

    // CREATE TECHNICIAN
    @Override
    public Technician createTechnician(Technician technician) {

        if (technicianRepo.existsByEmpCode(technician.getEmpCode())) {
            throw new IllegalArgumentException(
                    "Employee code already exists");
        }

        if (technicianRepo.existsByEmail(technician.getEmail())) {
            throw new IllegalArgumentException(
                    "Employee email already exists");
        }

        technician.setId(null);
        technician.setActive(true);

        return technicianRepo.save(technician);
    }

    // GET TECHNICIAN BY ID
    @Override
    @Transactional(readOnly = true)
    public Technician getTechnician(Long id) {

        Technician technician = technicianRepo.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Technician not found: " + id));

        if (!technician.isActive()) {
            throw new IllegalArgumentException(
                    "Technician is inactive");
        }

        return technician;
    }

    // GET ALL ACTIVE TECHNICIANS
    @Override
    @Transactional(readOnly = true)
    public List<Technician> getAllTechnician() {

        return technicianRepo.findByActiveTrue();
    }

    // UPDATE TECHNICIAN
    @Override
    public Technician updateTechnician(
            Long id, Technician technicians) {

        Technician existing = getTechnician(id);

        // Check duplicate email only if email has changed
        if (!existing.getEmail().equalsIgnoreCase(
                technicians.getEmail())) {

            if (technicianRepo.existsByEmail(
                    technicians.getEmail())) {

                throw new IllegalArgumentException(
                        "Employee email already exists");
            }
        }

        existing.setName(technicians.getName());
        existing.setEmail(technicians.getEmail());
        existing.setPhone(technicians.getPhone());
        existing.setSpecialization(
                technicians.getSpecialization());
        existing.setAvialable(technicians.getAvialable());
        existing.setCity(technicians.getCity());
        existing.setState(technicians.getState());
        existing.setZipCode(technicians.getZipCode());

        return technicianRepo.save(existing);
    }

    // SOFT DELETE TECHNICIAN
    @Override
    public void deleteTechnician(Long id) {

        Technician technician = getTechnician(id);

        technician.setActive(false);

        technicianRepo.save(technician);
    }
}
