package com.zidio.keystones.dto;

import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * KPI payload for the dashboard.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDTO {

    private long totalWorkOrders;
    private Map<String, Long> statusCounts;
    private long newUnassigned;
    private long inProgress;
    private long completed;
    private long overdueSla;
    private long availableTechnicians;
    private long totalCustomers;
    private long totalSites;
}
