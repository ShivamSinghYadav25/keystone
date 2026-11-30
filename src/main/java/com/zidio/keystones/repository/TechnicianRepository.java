package com.zidio.keystones.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.zidio.keystones.entity.Technician;
import com.zidio.keystones.enums.AvialableStatus;

@Repository

public interface TechnicianRepository extends JpaRepository<Technician,Long> {

	Optional<Technician>findByEmpCode(String empCode);
	Optional<Technician>findByEmail(String email);
	List<Technician>findByActiveTrue();
	List<Technician> findByAvialable(
		    AvialableStatus avialable
);
	boolean existsByEmpCode(String empCode);

	boolean existsByEmail(String email);
	
	
}
