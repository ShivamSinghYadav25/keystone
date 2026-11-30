package com.zidio.keystones.config;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.zidio.keystones.entity.Customer;
import com.zidio.keystones.entity.Site;
import com.zidio.keystones.entity.Technician;
import com.zidio.keystones.entity.UserAuth;
import com.zidio.keystones.entity.WorkOrder;
import com.zidio.keystones.entity.WorkOrderHistory;
import com.zidio.keystones.enums.AvialableStatus;
import com.zidio.keystones.enums.Priority;
import com.zidio.keystones.enums.Role;
import com.zidio.keystones.enums.WorkStatus;
import com.zidio.keystones.repository.CustomerRepository;
import com.zidio.keystones.repository.SiteRepository;
import com.zidio.keystones.repository.TechnicianRepository;
import com.zidio.keystones.repository.UserAuthRepo;
import com.zidio.keystones.repository.WorkOrderHistoryRepository;
import com.zidio.keystones.repository.WorkOrderRepository;

import lombok.RequiredArgsConstructor;

/**
 * Seeds a realistic demo workspace (customers, sites, technicians, work orders
 * and their audit history) so the UI can be explored locally without MySQL.
 *
 * Only active with the "demo" profile:
 * ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
 *
 * All demo accounts use the password Admin@1234.
 */
@Component
@Profile("demo")
@RequiredArgsConstructor
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final String PWD = "Admin@1234";

    private final CustomerRepository customerRepo;
    private final SiteRepository siteRepo;
    private final TechnicianRepository technicianRepo;
    private final WorkOrderRepository workOrderRepo;
    private final WorkOrderHistoryRepository historyRepo;
    private final UserAuthRepo userAuthRepo;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {

        if (customerRepo.count() > 0) {
            return;
        }

        seedUsers();
        List<Customer> customers = seedCustomers();
        List<Site> sites = seedSites(customers);
        List<Technician> techs = seedTechnicians();
        seedWorkOrders(customers, sites, techs);

        log.info("Seeded demo workspace: {} customers, {} sites, {} technicians, {} work orders",
                customerRepo.count(), siteRepo.count(), technicianRepo.count(), workOrderRepo.count());
    }

    private void seedUsers() {
        user("Maya", "Kapoor", "manager@keystones.com", Role.MANAGER);
        user("Dev", "Patel", "dispatcher@keystones.com", Role.DISPATCHER);
        user("Ravi", "Kumar", "tech@keystones.com", Role.TECHNICIAN);
        user("Priya", "Sharma", "customer@keystones.com", Role.CUSTOMER);
    }

    private void user(String first, String last, String email, Role role) {
        if (userAuthRepo.existsByEmail(email)) {
            return;
        }
        userAuthRepo.save(UserAuth.builder()
                .firstName(first)
                .lastName(last)
                .email(email)
                .password(passwordEncoder.encode(PWD))
                .phone("9876543210")
                .role(role)
                .build());
    }

    private List<Customer> seedCustomers() {
        return List.of(
                customerRepo.save(Customer.builder()
                        .userEmail("priya.sharma@acme-mfg.com")
                        .contactPerson("Priya Sharma")
                        .phone("+1 415 555 0111")
                        .address("480 Industrial Parkway, San Jose, CA")
                        .active(true)
                        .build()),
                customerRepo.save(Customer.builder()
                        .userEmail("daniel.okafor@northwind-retail.com")
                        .contactPerson("Daniel Okafor")
                        .phone("+1 312 555 0142")
                        .address("77 Lakeshore Drive, Chicago, IL")
                        .active(true)
                        .build()),
                customerRepo.save(Customer.builder()
                        .userEmail("elena.ruiz@vertexhealth.org")
                        .contactPerson("Dr. Elena Ruiz")
                        .phone("+1 617 555 0188")
                        .address("1200 Beacon Street, Boston, MA")
                        .active(true)
                        .build()),
                customerRepo.save(Customer.builder()
                        .userEmail("marcus.lee@blueharbor.co")
                        .contactPerson("Marcus Lee")
                        .phone("+1 206 555 0173")
                        .address("9 Pier 42, Seattle, WA")
                        .active(false)
                        .build()));
    }

    private List<Site> seedSites(List<Customer> customers) {
        return List.of(
                site(siteRepo, customers.get(0), "Acme Plant A", 1001L, "Assembly Block", 1L, 2L, 210L,
                        "San Jose", "California", "Near Gate 2", "USA", 95112L),
                site(siteRepo, customers.get(0), "Acme Warehouse West", 1002L, "Storage Bay", 4L, 1L, 12L,
                        "Fremont", "California", "Opposite rail yard", "USA", 94538L),
                site(siteRepo, customers.get(1), "Northwind Flagship Store", 2001L, "Retail Tower", 2L, 1L, 101L,
                        "Chicago", "Illinois", "Lakeshore entrance", "USA", 60611L),
                site(siteRepo, customers.get(1), "Northwind Distribution Center", 2002L, "Logistics Hub", 7L, 3L, 305L,
                        "Naperville", "Illinois", "Dock 7", "USA", 60540L),
                site(siteRepo, customers.get(2), "Vertex General Hospital", 3001L, "Main Wing", 1L, 5L, 512L,
                        "Boston", "Massachusetts", "Emergency block", "USA", 02116L),
                site(siteRepo, customers.get(2), "Vertex Diagnostic Lab", 3002L, "Lab Annex", 3L, 2L, 204L,
                        "Cambridge", "Massachusetts", "Beside pharmacy", "USA", 02139L),
                site(siteRepo, customers.get(3), "Blue Harbor Terminal 3", 4001L, "Cargo Terminal", 1L, 1L, 8L,
                        "Seattle", "Washington", "Crane gate", "USA", 98101L),
                site(siteRepo, customers.get(3), "Blue Harbor Cold Storage", 4002L, "Cold Room", 2L, 1L, 22L,
                        "Tacoma", "Washington", "Freezer aisle", "USA", 98402L));
    }

    private Site site(SiteRepository repo, Customer customer, String name, Long lanNo, String building,
                      Long buildingNo, Long floorNo, Long roomNo, String city, String state,
                      String landmark, String country, Long zip) {
        return repo.save(Site.builder()
                .siteName(name)
                .lanNo(lanNo)
                .buildingName(building)
                .buildingNo(buildingNo)
                .floorNo(floorNo)
                .roomNo(roomNo)
                .cityName(city)
                .stateName(state)
                .landMark(landmark)
                .countryName(country)
                .zipCode(zip)
                .customer(customer)
                .build());
    }

    private List<Technician> seedTechnicians() {
        return List.of(
                technician("Ravi Kumar", "ravi.kumar@keystones.com", "HVAC Systems", "EMP-1001",
                        AvialableStatus.AVIALABLE, "San Jose", "California", "95112"),
                technician("Sofia Alvarez", "sofia.alvarez@keystones.com", "Electrical", "EMP-1002",
                        AvialableStatus.BUSY, "Chicago", "Illinois", "60611"),
                technician("James Whitfield", "james.w@keystones.com", "Networking", "EMP-1003",
                        AvialableStatus.AVIALABLE, "Boston", "Massachusetts", "02116"),
                technician("Aisha Bello", "aisha.bello@keystones.com", "Plumbing", "EMP-1004",
                        AvialableStatus.UNAVIALABLE, "Seattle", "Washington", "98101"),
                technician("Tom Becker", "tom.becker@keystones.com", "Security Systems", "EMP-1005",
                        AvialableStatus.AVIALABLE, "Cambridge", "Massachusetts", "02139"));
    }

    private Technician technician(String name, String email, String spec, String code,
                                  AvialableStatus status, String city, String state, String zip) {
        return technicianRepo.save(Technician.builder()
                .name(name)
                .email(email)
                .phone("+1 555 0100")
                .specialization(spec)
                .empCode(code)
                .avialable(status)
                .active(true)
                .createdAt(LocalDateTime.now().minusDays(60))
                .city(city)
                .state(state)
                .zipCode(zip)
                .build());
    }

    private void seedWorkOrders(List<Customer> customers, List<Site> sites, List<Technician> techs) {

        // NEW, SLA already breached
        WorkOrder newOverdue = workOrder("Chiller unit not cooling on line 3",
                "Plant A chiller is running but supply air stays above 26C. Production line 3 is throttled.",
                Priority.CRITICAL, WorkStatus.NEW, customers.get(0), sites.get(0), null,
                LocalDateTime.now().minusDays(1), 6);
        created(newOverdue, "priya.sharma@acme-mfg.com", "Request raised by customer contact.");

        // NEW, no technician yet
        WorkOrder newUnassigned = workOrder("Quarterly HVAC filter replacement",
                "Routine filter swap for the warehouse air handling units. Access via dock 4.",
                Priority.LOW, WorkStatus.NEW, customers.get(0), sites.get(1), null,
                LocalDateTime.now().plusDays(9), 3);
        created(newUnassigned, "priya.sharma@acme-mfg.com", "Scheduled maintenance request.");

        // NEW, badge reader
        WorkOrder badge = workOrder("Replace faulty badge reader at gate 2",
                "Gate 2 reader rejects valid staff badges intermittently since Tuesday.",
                Priority.MEDIUM, WorkStatus.NEW, customers.get(1), sites.get(2), null,
                LocalDateTime.now().plusDays(4), 2);
        created(badge, "daniel.okafor@northwind-retail.com", "Reported by store manager.");

        // ASSIGNED
        WorkOrder assigned = workOrder("Backup generator fails weekly self-test",
                "Generator starts but drops load during the weekly transfer test. Needs diagnostics.",
                Priority.HIGH, WorkStatus.ASSIGNED, customers.get(2), sites.get(4), techs.get(1),
                LocalDateTime.now().plusDays(2), 4);
        created(assigned, "elena.ruiz@vertexhealth.org", "Critical infrastructure, hospital wing.");
        transition(assigned, WorkStatus.NEW, WorkStatus.ASSIGNED, "dispatcher@keystones.com",
                "Assigned to Sofia Alvarez (Electrical).", 3);

        // IN_PROGRESS, overdue
        WorkOrder inProgress = workOrder("Nurse call panel offline in ward 5",
                "Panel in ward 5 shows no response. Staff using handheld radios as a workaround.",
                Priority.CRITICAL, WorkStatus.IN_PROGRESS, customers.get(2), sites.get(4), techs.get(2),
                LocalDateTime.now().minusDays(2), 5);
        created(inProgress, "elena.ruiz@vertexhealth.org", "Patient safety issue reported.");
        transition(inProgress, WorkStatus.NEW, WorkStatus.ASSIGNED, "dispatcher@keystones.com",
                "Dispatched to James Whitfield.", 4);
        transition(inProgress, WorkStatus.ASSIGNED, WorkStatus.IN_PROGRESS, "james.w@keystones.com",
                "On site, tracing the panel bus.", 3);

        // IN_PROGRESS
        WorkOrder network = workOrder("Cold storage temperature sensors dropping offline",
                "Six sensors in the freezer aisle stop reporting every few hours.",
                Priority.MEDIUM, WorkStatus.IN_PROGRESS, customers.get(3), sites.get(7), techs.get(4),
                LocalDateTime.now().plusDays(3), 2);
        created(network, "marcus.lee@blueharbor.co", "Monitoring alerts raised by site supervisor.");
        transition(network, WorkStatus.NEW, WorkStatus.ASSIGNED, "dispatcher@keystones.com",
                "Assigned to Tom Becker.", 2);
        transition(network, WorkStatus.ASSIGNED, WorkStatus.IN_PROGRESS, "tom.becker@keystones.com",
                "Replacing gateway and re-pairing sensors.", 1);

        // ON_HOLD
        WorkOrder onHold = workOrder("Compressor replacement in cold room",
                "Compressor seized. Replacement unit ordered, awaiting delivery.",
                Priority.HIGH, WorkStatus.ON_HOLD, customers.get(3), sites.get(7), techs.get(0),
                LocalDateTime.now().plusDays(6), 5);
        created(onHold, "marcus.lee@blueharbor.co", "Unit failed during night shift.");
        transition(onHold, WorkStatus.NEW, WorkStatus.ASSIGNED, "dispatcher@keystones.com",
                "Assigned to Ravi Kumar (HVAC).", 4);
        transition(onHold, WorkStatus.ASSIGNED, WorkStatus.IN_PROGRESS, "ravi.kumar@keystones.com",
                "Diagnosed seized compressor.", 3);
        transition(onHold, WorkStatus.IN_PROGRESS, WorkStatus.ON_HOLD, "ravi.kumar@keystones.com",
                "On hold: waiting for replacement compressor (ETA 3 days).", 2);

        // COMPLETED
        WorkOrder completed = workOrder("Emergency lighting inspection - retail floor",
                "Annual inspection of emergency lights and exit signage.",
                Priority.MEDIUM, WorkStatus.COMPLETED, customers.get(1), sites.get(3), techs.get(1),
                LocalDateTime.now().plusDays(1), 7);
        created(completed, "daniel.okafor@northwind-retail.com", "Compliance inspection.");
        transition(completed, WorkStatus.NEW, WorkStatus.ASSIGNED, "dispatcher@keystones.com",
                "Assigned to Sofia Alvarez.", 6);
        transition(completed, WorkStatus.ASSIGNED, WorkStatus.IN_PROGRESS, "sofia.alvarez@keystones.com",
                "Started inspection at dock 7.", 5);
        transition(completed, WorkStatus.IN_PROGRESS, WorkStatus.COMPLETED, "sofia.alvarez@keystones.com",
                "All 18 fixtures tested, two lamps replaced.", 4);

        // CLOSED
        WorkOrder closed = workOrder("Wi-Fi dead zone in diagnostics lab",
                "Access points in lab annex drop connections near the freezer bank.",
                Priority.LOW, WorkStatus.CLOSED, customers.get(2), sites.get(5), techs.get(2),
                LocalDateTime.now().minusDays(5), 12);
        created(closed, "elena.ruiz@vertexhealth.org", "Lab staff reported dropped connections.");
        transition(closed, WorkStatus.NEW, WorkStatus.ASSIGNED, "dispatcher@keystones.com",
                "Assigned to James Whitfield.", 10);
        transition(closed, WorkStatus.ASSIGNED, WorkStatus.IN_PROGRESS, "james.w@keystones.com",
                "Site survey completed.", 9);
        transition(closed, WorkStatus.IN_PROGRESS, WorkStatus.COMPLETED, "james.w@keystones.com",
                "Added one access point, coverage verified.", 8);
        transition(closed, WorkStatus.COMPLETED, WorkStatus.CLOSED, "manager@keystones.com",
                "Customer confirmed resolution. Closing.", 7);

        // CANCELLED
        WorkOrder cancelled = workOrder("Relocate reception desk power outlets",
                "Customer requested outlet relocation before renovation.",
                Priority.LOW, WorkStatus.CANCELLED, customers.get(3), sites.get(6), null,
                LocalDateTime.now().plusDays(14), 9);
        created(cancelled, "marcus.lee@blueharbor.co", "Raised during renovation planning.");
        transition(cancelled, WorkStatus.NEW, WorkStatus.CANCELLED, "manager@keystones.com",
                "Cancelled: renovation postponed by customer.", 6);
    }

    private WorkOrder workOrder(String title, String description, Priority priority, WorkStatus status,
                                Customer customer, Site site, Technician tech, LocalDateTime sla, int daysAgo) {
        return workOrderRepo.save(WorkOrder.builder()
                .title(title)
                .description(description)
                .priority(priority)
                .workStatus(status)
                .customerId(customer.getId())
                .siteId(site.getId())
                .technicianId(tech == null ? null : tech.getId())
                .slaDueDate(sla)
                .createdAt(LocalDateTime.now().minusDays(daysAgo))
                .updatedAt(LocalDateTime.now().minusDays(Math.max(daysAgo - 1, 0)))
                .build());
    }

    private void created(WorkOrder wo, String by, String note) {
        historyRepo.save(WorkOrderHistory.builder()
                .workOrderId(wo.getId())
                .fromStatus(null)
                .toStatus(wo.getWorkStatus())
                .changedBy(by)
                .changedAt(wo.getCreatedAt())
                .note(note)
                .build());
    }

    private void transition(WorkOrder wo, WorkStatus from, WorkStatus to, String by, String note, int daysAgo) {
        historyRepo.save(WorkOrderHistory.builder()
                .workOrderId(wo.getId())
                .fromStatus(from)
                .toStatus(to)
                .changedBy(by)
                .changedAt(LocalDateTime.now().minusDays(daysAgo))
                .note(note)
                .build());
    }
}
