package com.zidio.keystones.service;

import java.util.List;

import com.zidio.keystones.dto.SiteDTO;

public interface SiteService {

	public SiteDTO createSite(SiteDTO site);
	
	public SiteDTO updateSite(Long siteId,SiteDTO sites);
	
	public SiteDTO getSite(Long id);
	
	public List<SiteDTO>getAllSite(Long customerId);
	
	public void deleteSite(Long id);
	
	
	
}
