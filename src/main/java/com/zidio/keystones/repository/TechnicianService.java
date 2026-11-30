package com.zidio.keystones.repository;

import java.util.List;

import com.zidio.keystones.entity.Technician;

public interface TechnicianService {

	public Technician createTechnician(Technician technician);
	public Technician getTechnician(Long id);
	public List<Technician>getAllTechnician();
	public Technician updateTechnician(Long id,Technician technicians);
	public void deleteTechnician(Long id);
	
	
}
