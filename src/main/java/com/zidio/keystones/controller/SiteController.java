
package com.zidio.keystones.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.access.prepost.PreAuthorize;

import com.zidio.keystones.dto.SiteDTO;
import com.zidio.keystones.service.SiteService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/sites")
@RequiredArgsConstructor
public class SiteController {

    private final SiteService siteService;

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('CREATE_SITE')")
    @PostMapping("/create")
    public ResponseEntity<SiteDTO> createSite(
            @RequestBody SiteDTO site) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(siteService.createSite(site));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('UPDATE_SITE')")
    @PutMapping("/update/{id}")
    public ResponseEntity<SiteDTO> updateSite(
            @PathVariable Long id,
            @RequestBody SiteDTO site) {

        return ResponseEntity.ok(
                siteService.updateSite(id, site));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_SITE')")
    @GetMapping("/getSite/{id}")
    public ResponseEntity<SiteDTO> getSite(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                siteService.getSite(id));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('VIEW_SITE')")
    @GetMapping("/all/{customerId}")
    public ResponseEntity<List<SiteDTO>> getAllSite(
            @PathVariable Long customerId) {

        return ResponseEntity.ok(
                siteService.getAllSite(customerId));
    }

    @PreAuthorize("hasRole('ADMIN') or hasAuthority('DELETE_SITE')")
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteSite(
            @PathVariable Long id) {

        siteService.deleteSite(id);

        return ResponseEntity.noContent().build();
    }
}
