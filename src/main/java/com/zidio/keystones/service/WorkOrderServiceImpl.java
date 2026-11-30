package com.zidio.keystones.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.zidio.keystones.dto.DashboardStatsDTO;
import com.zidio.keystones.dto.WorkOrderAssignDTO;
import com.zidio.keystones.dto.WorkOrderHistoryDTO;
import com.zidio.keystones.dto.WorkOrderRequestDTO;
import com.zidio.keystones.dto.WorkOrderResponseDTO;
import com.zidio.keystones.dto.WorkOrderStatusUpdateDTO;
import com.zidio.keystones.entity.Customer;
import com.zidio.keystones.entity.Site;
import com.zidio.keystones.entity.Technician;
import com.zidio.keystones.entity.WorkOrder;
import com.zidio.keystones.entity.WorkOrderHistory;
import com.zidio.keystones.enums.AvialableStatus;
import com.zidio.keystones.enums.Priority;
import com.zidio.keystones.enums.WorkStatus;
import com.zidio.keystones.repository.CustomerRepository;
import com.zidio.keystones.repository.SiteRepository;
import com.zidio.keystones.repository.TechnicianRepository;
import com.zidio.keystones.repository.WorkOrderHistoryRepository;
import com.zidio.keystones.repository.WorkOrderRepository;
import com.zidio.keystones.security.SecurityUtils;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkOrderServiceImpl implements WorkOrderService {

    private static final Logger log =
            LoggerFactory.getLogger(WorkOrderServiceImpl.class);

    /** Allowed work-flow transitions. */
    private static final Map<WorkStatus, Set<WorkStatus>> ALLOWED_TRANSITIONS =
            Map.of(
                    WorkStatus.NEW, Set.of(
                            WorkStatus.ASSIGNED,
                            WorkStatus.CANCELLED),
                    WorkStatus.ASSIGNED, Set.of(
                            WorkStatus.IN_PROGRESS,
                            WorkStatus.ON_HOLD,
                            WorkStatus.CANCELLED),
                    WorkStatus.IN_PROGRESS, Set.of(
                            WorkStatus.ON_HOLD,
                            WorkStatus.COMPLETED,
                            WorkStatus.CANCELLED),
                    WorkStatus.ON_HOLD, Set.of(
                            WorkStatus.IN_PROGRESS,
                            WorkStatus.CANCELLED),
                    WorkStatus.COMPLETED, Set.of(
                            WorkStatus.CLOSED,
                            WorkStatus.IN_PROGRESS)
            );

    /** Statuses that keep a technician occupied. */
    private static final List<WorkStatus> ACTIVE_STATUSES =
            List.of(WorkStatus.ASSIGNED, WorkStatus.IN_PROGRESS);

    /** Statuses that free a technician again. */
    private static final List<WorkStatus> FINAL_STATUSES =
            List.of(WorkStatus.COMPLETED, WorkStatus.CLOSED, WorkStatus.CANCELLED);

    private final WorkOrderRepository workOrderRepo;
    private final WorkOrderHistoryRepository historyRepo;
    private final CustomerRepository customerRepo;
    private final SiteRepository siteRepo;
    private final TechnicianRepository technicianRepo;
    private final WorkOrderNotificationService notifier;

    // ================= CREATE =================

    @Override
    public WorkOrderResponseDTO create(WorkOrderRequestDTO request) {

        Customer customer = resolveCustomerForCreate(request);

        Site site = siteRepo.findById(request.getSiteId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Site not found: " + request.getSiteId()));

        Long siteCustomerId = site.getCustomer() == null
                ? null
                : site.getCustomer().getId();

        if (siteCustomerId == null || !siteCustomerId.equals(customer.getId())) {
            throw new IllegalArgumentException(
                    "Site " + site.getId()
                    + " does not belong to customer " + customer.getId());
        }

        Technician technician = null;

        if (request.getTechnicianId() != null) {
            technician = technicianRepo.findById(request.getTechnicianId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Technician not found: " + request.getTechnicianId()));
        }

        WorkStatus initialStatus = technician != null
                ? WorkStatus.ASSIGNED
                : WorkStatus.NEW;

        WorkOrder order = WorkOrder.builder()
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .priority(request.getPriority())
                .workStatus(initialStatus)
                .customerId(customer.getId())
                .siteId(site.getId())
                .technicianId(technician != null ? technician.getId() : null)
                .slaDueDate(request.getSlaDueDate())
                .build();

        WorkOrder saved = workOrderRepo.save(order);

        String note = technician != null
                ? "Work order created and assigned to " + technician.getName()
                : "Work order created";

        recordHistory(saved.getId(), null, initialStatus, note);

        if (technician != null) {
            markTechnicianBusy(technician);

            notifier.notifyQuietly(
                    technician.getEmail(),
                    "New work order assigned: " + saved.getTitle(),
                    buildMailBody(saved, "A new work order has been assigned to you."));
        }

        notifier.notifyQuietly(
                customer.getUserEmail(),
                "Work order raised: " + saved.getTitle(),
                buildMailBody(saved, "Your service request has been registered."));

        return toResponse(saved);
    }

    // ================= READ =================

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderResponseDTO> getAll(
            WorkStatus status,
            Priority priority,
            Long technicianId,
            Long customerId) {

        List<WorkOrder> orders;

        if (SecurityUtils.isCustomer()) {

            Customer own = findCustomerOfCurrentUser();

            if (own == null) {
                return List.of();
            }

            customerId = own.getId();
            orders = workOrderRepo.findByCustomerId(customerId);

        } else if (SecurityUtils.isTechnician()) {

            Technician tech = findTechnicianOfCurrentUser();

            if (tech == null) {
                return List.of();
            }

            technicianId = tech.getId();
            orders = workOrderRepo.findByTechnicianId(technicianId);

        } else {
            orders = workOrderRepo.findAll();
        }

        final Long customerFilter = customerId;
        final Long technicianFilter = technicianId;

        List<WorkOrder> filtered = orders.stream()
                .filter(order -> status == null
                        || order.getWorkStatus() == status)
                .filter(order -> priority == null
                        || order.getPriority() == priority)
                .filter(order -> technicianFilter == null
                        || technicianFilter.equals(order.getTechnicianId()))
                .filter(order -> customerFilter == null
                        || customerFilter.equals(order.getCustomerId()))
                .sorted(Comparator.comparing(
                        WorkOrder::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        return enrich(filtered);
    }

    @Override
    @Transactional(readOnly = true)
    public WorkOrderResponseDTO getById(Long id) {

        return toResponse(loadAuthorized(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderHistoryDTO> getHistory(Long workOrderId) {

        loadAuthorized(workOrderId);

        Map<Long, String> titles = new LinkedHashMap<>();
        workOrderRepo.findById(workOrderId)
                .ifPresent(order -> titles.put(order.getId(), order.getTitle()));

        return historyRepo.findByWorkOrderIdOrderByChangedAtAsc(workOrderId)
                .stream()
                .map(entry -> toHistoryDto(entry, titles))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderHistoryDTO> getAllHistory() {

        Map<Long, String> titles = workOrderRepo.findAll()
                .stream()
                .collect(Collectors.toMap(
                        WorkOrder::getId,
                        WorkOrder::getTitle,
                        (a, b) -> a));

        return historyRepo.findAllByOrderByChangedAtDesc()
                .stream()
                .map(entry -> toHistoryDto(entry, titles))
                .toList();
    }

    // ================= UPDATE =================

    @Override
    public WorkOrderResponseDTO update(Long id, WorkOrderRequestDTO request) {

        WorkOrder order = workOrderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Work order not found: " + id));

        if (request.getCustomerId() != null
                && !order.getCustomerId().equals(request.getCustomerId())) {
            throw new IllegalArgumentException(
                    "The customer of an existing work order cannot be changed");
        }

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            order.setTitle(request.getTitle().trim());
        }

        if (request.getDescription() != null) {
            order.setDescription(request.getDescription());
        }

        if (request.getPriority() != null) {
            order.setPriority(request.getPriority());
        }

        if (request.getSlaDueDate() != null) {
            order.setSlaDueDate(request.getSlaDueDate());
        }

        if (request.getSiteId() != null) {

            Site site = siteRepo.findById(request.getSiteId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Site not found: " + request.getSiteId()));

            Long siteCustomerId = site.getCustomer() == null
                    ? null
                    : site.getCustomer().getId();

            if (siteCustomerId == null
                    || !order.getCustomerId().equals(siteCustomerId)) {
                throw new IllegalArgumentException(
                        "Site " + site.getId()
                        + " does not belong to the work order customer");
            }

            order.setSiteId(site.getId());
        }

        return toResponse(workOrderRepo.save(order));
    }

    // ================= ASSIGN =================

    @Override
    public WorkOrderResponseDTO assign(Long id, WorkOrderAssignDTO request) {

        WorkOrder order = workOrderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Work order not found: " + id));

        if (request.getTechnicianId() == null) {
            throw new IllegalArgumentException("technicianId is required");
        }

        Technician technician = technicianRepo
                .findById(request.getTechnicianId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Technician not found: " + request.getTechnicianId()));

        WorkStatus current = order.getWorkStatus();

        if (FINAL_STATUSES.contains(current)) {
            throw new IllegalArgumentException(
                    "Cannot assign a technician to a " + current + " work order");
        }

        if (current == WorkStatus.IN_PROGRESS) {
            throw new IllegalArgumentException(
                    "Work order is already in progress; put it on hold before reassigning");
        }

        WorkStatus target = current == WorkStatus.ON_HOLD
                ? WorkStatus.ON_HOLD
                : WorkStatus.ASSIGNED;

        Long previousTechnicianId = order.getTechnicianId();

        order.setTechnicianId(technician.getId());
        order.setWorkStatus(target);

        WorkOrder saved = workOrderRepo.save(order);

        String note = request.getNote() != null && !request.getNote().isBlank()
                ? request.getNote().trim()
                : "Assigned to " + technician.getName()
                  + (technician.getEmpCode() == null
                        ? ""
                        : " (" + technician.getEmpCode() + ")");

        recordHistory(saved.getId(), current, target, note);

        markTechnicianBusy(technician);

        if (previousTechnicianId != null
                && !previousTechnicianId.equals(technician.getId())) {
            releaseTechnicianIfIdle(previousTechnicianId);
        }

        notifier.notifyQuietly(
                technician.getEmail(),
                "Work order assigned: " + saved.getTitle(),
                buildMailBody(saved, "A work order has been assigned to you."));

        return toResponse(saved);
    }

    // ================= STATUS TRANSITION =================

    @Override
    public WorkOrderResponseDTO updateStatus(
            Long id, WorkOrderStatusUpdateDTO request) {

        WorkOrder order = workOrderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Work order not found: " + id));

        if (request.getTargetStatus() == null) {
            throw new IllegalArgumentException("targetStatus is required");
        }

        WorkStatus current = order.getWorkStatus();
        WorkStatus target = request.getTargetStatus();

        if (target == current) {
            throw new IllegalArgumentException(
                    "Work order is already in status " + current);
        }

        Set<WorkStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(
                current, Set.of());

        if (!allowed.contains(target)) {
            throw new IllegalArgumentException(
                    "Invalid status transition: " + current + " -> " + target);
        }

        if (target == WorkStatus.ASSIGNED) {

            Long technicianId = request.getTechnicianId() != null
                    ? request.getTechnicianId()
                    : order.getTechnicianId();

            if (technicianId == null) {
                throw new IllegalArgumentException(
                        "technicianId is required to assign a work order");
            }

            Technician technician = technicianRepo.findById(technicianId)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Technician not found: " + technicianId));

            order.setTechnicianId(technician.getId());
            markTechnicianBusy(technician);
        }

        order.setWorkStatus(target);

        WorkOrder saved = workOrderRepo.save(order);

        String note = request.getNote() != null && !request.getNote().isBlank()
                ? request.getNote().trim()
                : "Status changed from " + current + " to " + target;

        recordHistory(saved.getId(), current, target, note);

        if (FINAL_STATUSES.contains(target)) {
            releaseTechnicianIfIdle(saved.getTechnicianId());
        }

        if (target == WorkStatus.COMPLETED) {

            Customer customer = customerRepo.findById(saved.getCustomerId())
                    .orElse(null);

            if (customer != null) {
                notifier.notifyQuietly(
                        customer.getUserEmail(),
                        "Work order completed: " + saved.getTitle(),
                        buildMailBody(saved, "Your work order has been completed."));
            }
        }

        return toResponse(saved);
    }

    // ================= DELETE =================

    @Override
    public void delete(Long id) {

        WorkOrder order = workOrderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Work order not found: " + id));

        Long technicianId = order.getTechnicianId();

        historyRepo.deleteByWorkOrderId(id);
        workOrderRepo.delete(order);

        releaseTechnicianIfIdle(technicianId);
    }

    // ================= DASHBOARD =================

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsDTO getDashboardStats() {

        List<WorkOrder> orders = workOrderRepo.findAll();

        Map<String, Long> statusCounts = new EnumMap<>(WorkStatus.class)
                .entrySet()
                .stream()
                .collect(Collectors.toMap(
                        entry -> entry.getKey().name(),
                        entry -> 0L));

        for (WorkStatus status : WorkStatus.values()) {
            statusCounts.put(status.name(), 0L);
        }

        LocalDateTime now = LocalDateTime.now();
        long overdue = 0;

        for (WorkOrder order : orders) {

            WorkStatus status = order.getWorkStatus();

            if (status != null) {
                statusCounts.merge(status.name(), 1L, Long::sum);
            }

            if (order.getSlaDueDate() != null
                    && order.getSlaDueDate().isBefore(now)
                    && status != null
                    && !FINAL_STATUSES.contains(status)) {
                overdue++;
            }
        }

        long availableTechnicians = technicianRepo.findByActiveTrue()
                .stream()
                .filter(tech -> tech.getAvialable() == AvialableStatus.AVIALABLE)
                .count();

        return DashboardStatsDTO.builder()
                .totalWorkOrders(orders.size())
                .statusCounts(statusCounts)
                .newUnassigned(statusCounts.getOrDefault(
                        WorkStatus.NEW.name(), 0L))
                .inProgress(statusCounts.getOrDefault(
                        WorkStatus.IN_PROGRESS.name(), 0L))
                .completed(statusCounts.getOrDefault(
                        WorkStatus.COMPLETED.name(), 0L)
                        + statusCounts.getOrDefault(
                                WorkStatus.CLOSED.name(), 0L))
                .overdueSla(overdue)
                .availableTechnicians(availableTechnicians)
                .totalCustomers(customerRepo.count())
                .totalSites(siteRepo.count())
                .build();
    }

    // ================= CUSTOMER SELF PROFILE =================

    @Override
    @Transactional(readOnly = true)
    public Object getMyCustomerProfile() {

        Customer customer = findCustomerOfCurrentUser();

        if (customer == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No customer profile is linked to " + SecurityUtils.currentUserEmail());
        }

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("id", customer.getId());
        profile.put("userEmail", customer.getUserEmail());
        profile.put("contactPerson", customer.getContactPerson());
        profile.put("phone", customer.getPhone());
        profile.put("address", customer.getAddress());
        profile.put("active", customer.isActive());

        List<Map<String, Object>> sites = new ArrayList<>();

        for (Site site : siteRepo.findByCustomer_Id(customer.getId())) {
            Map<String, Object> siteInfo = new LinkedHashMap<>();
            siteInfo.put("id", site.getId());
            siteInfo.put("siteName", site.getSiteName());
            siteInfo.put("cityName", site.getCityName());
            siteInfo.put("stateName", site.getStateName());
            sites.add(siteInfo);
        }

        profile.put("sites", sites);

        return profile;
    }

    // ================= HELPERS =================

    private Customer resolveCustomerForCreate(WorkOrderRequestDTO request) {

        if (SecurityUtils.isCustomer()) {

            Customer own = findCustomerOfCurrentUser();

            if (own == null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "No customer profile is linked to your account");
            }

            if (request.getCustomerId() != null
                    && !own.getId().equals(request.getCustomerId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You can only raise requests for your own customer profile");
            }

            return own;
        }

        if (request.getCustomerId() == null) {
            throw new IllegalArgumentException("Customer is required");
        }

        return customerRepo.findById(request.getCustomerId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Customer not found: " + request.getCustomerId()));
    }

    private Customer findCustomerOfCurrentUser() {

        return customerRepo.findByUserEmail(SecurityUtils.currentUserEmail())
                .orElse(null);
    }

    private Technician findTechnicianOfCurrentUser() {

        return technicianRepo.findByEmail(SecurityUtils.currentUserEmail())
                .orElse(null);
    }

    private WorkOrder loadAuthorized(Long id) {

        WorkOrder order = workOrderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Work order not found: " + id));

        if (SecurityUtils.isCustomer()) {

            Customer own = findCustomerOfCurrentUser();

            if (own == null || !own.getId().equals(order.getCustomerId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You can only access your own work orders");
            }

        } else if (SecurityUtils.isTechnician()) {

            Technician tech = findTechnicianOfCurrentUser();

            if (tech == null || !tech.getId().equals(order.getTechnicianId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You can only access work orders assigned to you");
            }
        }

        return order;
    }

    private void recordHistory(
            Long workOrderId,
            WorkStatus fromStatus,
            WorkStatus toStatus,
            String note) {

        WorkOrderHistory history = WorkOrderHistory.builder()
                .workOrderId(workOrderId)
                .fromStatus(fromStatus)
                .toStatus(toStatus)
                .changedBy(SecurityUtils.currentUserEmail())
                .changedAt(LocalDateTime.now())
                .note(note)
                .build();

        historyRepo.save(history);
    }

    private void markTechnicianBusy(Technician technician) {

        if (technician == null) {
            return;
        }

        if (technician.getAvialable() == AvialableStatus.UNAVIALABLE) {
            return;
        }

        technician.setAvialable(AvialableStatus.BUSY);
        technicianRepo.save(technician);
    }

    private void releaseTechnicianIfIdle(Long technicianId) {

        if (technicianId == null) {
            return;
        }

        long activeCount = workOrderRepo
                .countByTechnicianIdAndWorkStatusIn(
                        technicianId, ACTIVE_STATUSES);

        if (activeCount > 0) {
            return;
        }

        technicianRepo.findById(technicianId).ifPresent(technician -> {

            if (technician.getAvialable() != AvialableStatus.UNAVIALABLE) {
                technician.setAvialable(AvialableStatus.AVIALABLE);
                technicianRepo.save(technician);
            }
        });
    }

    private List<WorkOrderResponseDTO> enrich(List<WorkOrder> orders) {

        if (orders.isEmpty()) {
            return List.of();
        }

        Map<Long, Customer> customers = customerRepo.findAll()
                .stream()
                .collect(Collectors.toMap(
                        Customer::getId,
                        Function.identity(),
                        (a, b) -> a));

        Map<Long, Technician> technicians = technicianRepo.findAll()
                .stream()
                .collect(Collectors.toMap(
                        Technician::getId,
                        Function.identity(),
                        (a, b) -> a));

        Map<Long, Site> sites = siteRepo.findAll()
                .stream()
                .collect(Collectors.toMap(
                        Site::getId,
                        Function.identity(),
                        (a, b) -> a));

        List<WorkOrderResponseDTO> result = new ArrayList<>(orders.size());

        for (WorkOrder order : orders) {
            result.add(mapOrder(
                    order,
                    customers.get(order.getCustomerId()),
                    sites.get(order.getSiteId()),
                    technicians.get(order.getTechnicianId())));
        }

        return result;
    }

    private WorkOrderResponseDTO toResponse(WorkOrder order) {

        Customer customer = order.getCustomerId() == null
                ? null
                : customerRepo.findById(order.getCustomerId()).orElse(null);

        Site site = order.getSiteId() == null
                ? null
                : siteRepo.findById(order.getSiteId()).orElse(null);

        Technician technician = order.getTechnicianId() == null
                ? null
                : technicianRepo.findById(order.getTechnicianId()).orElse(null);

        return mapOrder(order, customer, site, technician);
    }

    private WorkOrderResponseDTO mapOrder(
            WorkOrder order,
            Customer customer,
            Site site,
            Technician technician) {

        return WorkOrderResponseDTO.builder()
                .id(order.getId())
                .title(order.getTitle())
                .description(order.getDescription())
                .priority(order.getPriority())
                .workStatus(order.getWorkStatus())
                .customerId(order.getCustomerId())
                .siteId(order.getSiteId())
                .technicianId(order.getTechnicianId())
                .createdAt(order.getCreatedAt())
                .slaDueDate(order.getSlaDueDate())
                .updatedAt(order.getUpdatedAt())
                .customerContactPerson(customer == null
                        ? null : customer.getContactPerson())
                .customerEmail(customer == null
                        ? null : customer.getUserEmail())
                .siteName(site == null ? null : site.getSiteName())
                .technicianName(technician == null
                        ? null : technician.getName())
                .technicianEmpCode(technician == null
                        ? null : technician.getEmpCode())
                .build();
    }

    private WorkOrderHistoryDTO toHistoryDto(
            WorkOrderHistory entry, Map<Long, String> titles) {

        return WorkOrderHistoryDTO.builder()
                .id(entry.getId())
                .workOrderId(entry.getWorkOrderId())
                .workOrderTitle(titles.get(entry.getWorkOrderId()))
                .fromStatus(entry.getFromStatus())
                .toStatus(entry.getToStatus())
                .changedBy(entry.getChangedBy())
                .changedAt(entry.getChangedAt())
                .note(entry.getNote())
                .build();
    }

    private String buildMailBody(WorkOrder order, String intro) {

        return intro
                + "\n\nWork order: #" + order.getId()
                + "\nTitle: " + order.getTitle()
                + "\nPriority: " + order.getPriority()
                + "\nStatus: " + order.getWorkStatus()
                + "\n\n- Keystones Service Desk";
    }
}
