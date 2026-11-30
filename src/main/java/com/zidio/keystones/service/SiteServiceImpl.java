
package com.zidio.keystones.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.zidio.keystones.dto.SiteDTO;
import com.zidio.keystones.entity.Customer;
import com.zidio.keystones.entity.Site;
import com.zidio.keystones.repository.CustomerRepository;
import com.zidio.keystones.repository.SiteRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class SiteServiceImpl implements SiteService {

    private final SiteRepository siteRepo;
    private final CustomerRepository customerRepo;

    // CREATE SITE
    public SiteDTO createSite(SiteDTO dto) {

        Customer customer = customerRepo.findById(dto.getCustomerId())
                .orElseThrow(() ->
                        new RuntimeException("Customer not found"));

        Site site = new Site();

        site.setSiteName(dto.getSiteName());
        site.setLanNo(dto.getLanNo());
        site.setBuildingName(dto.getBuildingName());
        site.setBuildingNo(dto.getBuildingNo());
        site.setFloorNo(dto.getFloorNo());
        site.setRoomNo(dto.getRoomNo());
        site.setCityName(dto.getCityName());
        site.setStateName(dto.getStateName());
        site.setLandMark(dto.getLandMark());
        site.setCountryName(dto.getCountryName());
        site.setZipCode(dto.getZipCode());

        site.setCustomer(customer);

        Site savedSite = siteRepo.save(site);

        return mapToDTO(savedSite);
    }

    // UPDATE SITE
    public SiteDTO updateSite(Long id, SiteDTO dto) {

        Site site = siteRepo.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Site not found"));

        site.setSiteName(dto.getSiteName());
        site.setLanNo(dto.getLanNo());
        site.setBuildingName(dto.getBuildingName());
        site.setBuildingNo(dto.getBuildingNo());
        site.setFloorNo(dto.getFloorNo());
        site.setRoomNo(dto.getRoomNo());
        site.setCityName(dto.getCityName());
        site.setStateName(dto.getStateName());
        site.setLandMark(dto.getLandMark());
        site.setCountryName(dto.getCountryName());
        site.setZipCode(dto.getZipCode());

        // Change customer only when a customerId is supplied
        if (dto.getCustomerId() != null) {

            Customer customer = customerRepo.findById(dto.getCustomerId())
                    .orElseThrow(() ->
                            new RuntimeException("Customer not found"));

            site.setCustomer(customer);
        }

        Site updatedSite = siteRepo.save(site);

        return mapToDTO(updatedSite);
    }

    // GET SITE BY ID
    @Transactional(readOnly = true)
    public SiteDTO getSite(Long id) {

        Site site = siteRepo.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Site not found"));

        return mapToDTO(site);
    }

    // GET ALL SITES BY CUSTOMER ID
    @Transactional(readOnly = true)
    public List<SiteDTO> getAllSite(Long customerId) {

        return siteRepo.findByCustomer_Id(customerId)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // DELETE SITE
    public void deleteSite(Long id) {

        Site site = siteRepo.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Site not found"));

        siteRepo.delete(site);
    }

    // ENTITY TO DTO MAPPING
    private SiteDTO mapToDTO(Site site) {

        SiteDTO dto = new SiteDTO();

        dto.setId(site.getId());
        dto.setSiteName(site.getSiteName());
        dto.setLanNo(site.getLanNo());
        dto.setBuildingName(site.getBuildingName());
        dto.setBuildingNo(site.getBuildingNo());
        dto.setFloorNo(site.getFloorNo());
        dto.setRoomNo(site.getRoomNo());
        dto.setCityName(site.getCityName());
        dto.setStateName(site.getStateName());
        dto.setLandMark(site.getLandMark());
        dto.setCountryName(site.getCountryName());
        dto.setZipCode(site.getZipCode());

        if (site.getCustomer() != null) {
            dto.setCustomerId(site.getCustomer().getId());
        }

        return dto;
    }
}
