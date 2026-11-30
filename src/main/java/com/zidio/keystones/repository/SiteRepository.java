
package com.zidio.keystones.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.zidio.keystones.entity.Site;

@Repository
public interface SiteRepository extends JpaRepository<Site, Long> {

    List<Site> findByCustomer_Id(Long customerId);
}
