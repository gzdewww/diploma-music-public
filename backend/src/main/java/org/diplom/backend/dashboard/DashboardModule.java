package org.diplom.backend.dashboard;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Entity
@Table(name = "tracks")
class DashboardTrackEntity {
    @Id
    public String id;
    public String title;
    @Column(name = "producer_id")
    public String producerId;
}

@Entity
@Table(name = "licenses")
class DashboardLicenseEntity {
    @Id
    public String id;
    @Column(name = "track_id")
    public String trackId;
    public BigDecimal price;
    @Column(name = "issued_at")
    public OffsetDateTime issuedAt;
}

interface ProducerAggregateProjection {
    Long getSalesCount();
    BigDecimal getRevenue();
}

interface TrackAggregateProjection {
    String getTrackId();
    String getTitle();
    Long getSalesCount();
    BigDecimal getRevenue();
}

interface ActivityAggregateProjection {
    LocalDate getDay();
    Long getSalesCount();
    BigDecimal getRevenue();
}

interface ProducerDashboardRepository extends JpaRepository<DashboardLicenseEntity, String> {
    @Query(value = """
        select cast(count(*) as bigint) as salesCount, coalesce(sum(l.price), 0) as revenue
        from licenses l
        join tracks t on t.id = l.track_id
        where t.producer_id = :producerId and l.issued_at between :from and :to
        """, nativeQuery = true)
    ProducerAggregateProjection producerTotals(String producerId, OffsetDateTime from, OffsetDateTime to);

    @Query(value = """
        select l.track_id as trackId, coalesce(t.title, 'Unknown') as title,
               cast(count(*) as bigint) as salesCount, coalesce(sum(l.price), 0) as revenue
        from licenses l
        join tracks t on t.id = l.track_id
        where t.producer_id = :producerId and l.issued_at between :from and :to
        group by l.track_id, t.title
        order by salesCount desc, revenue desc
        limit :limit
        """, nativeQuery = true)
    List<TrackAggregateProjection> producerTopTracks(String producerId, OffsetDateTime from, OffsetDateTime to, int limit);

    @Query(value = """
        select cast(l.issued_at as date) as day,
               cast(count(*) as bigint) as salesCount,
               coalesce(sum(l.price), 0) as revenue
        from licenses l
        join tracks t on t.id = l.track_id
        where t.producer_id = :producerId and l.issued_at between :from and :to
        group by cast(l.issued_at as date)
        order by day asc
        """, nativeQuery = true)
    List<ActivityAggregateProjection> producerActivity(String producerId, OffsetDateTime from, OffsetDateTime to);

    @Query(value = """
        select cast(count(*) as bigint) as salesCount, coalesce(sum(l.price), 0) as revenue
        from licenses l
        where l.issued_at between :from and :to
        """, nativeQuery = true)
    ProducerAggregateProjection adminTotals(OffsetDateTime from, OffsetDateTime to);

    @Query(value = """
        select l.track_id as trackId, coalesce(t.title, 'Unknown') as title,
               cast(count(*) as bigint) as salesCount, coalesce(sum(l.price), 0) as revenue
        from licenses l
        left join tracks t on t.id = l.track_id
        where l.issued_at between :from and :to
        group by l.track_id, t.title
        order by salesCount desc, revenue desc
        limit :limit
        """, nativeQuery = true)
    List<TrackAggregateProjection> adminTopTracks(OffsetDateTime from, OffsetDateTime to, int limit);

    @Query(value = """
        select cast(l.issued_at as date) as day,
               cast(count(*) as bigint) as salesCount,
               coalesce(sum(l.price), 0) as revenue
        from licenses l
        where l.issued_at between :from and :to
        group by cast(l.issued_at as date)
        order by day asc
        """, nativeQuery = true)
    List<ActivityAggregateProjection> adminActivity(OffsetDateTime from, OffsetDateTime to);
}

record DashboardSummary(Long salesCount, BigDecimal revenue) {}
record DashboardTopTrack(String trackId, String title, Long salesCount, BigDecimal revenue) {}
record DashboardActivity(LocalDate day, Long salesCount, BigDecimal revenue) {}
record DashboardResponse(DashboardSummary summary, List<DashboardTopTrack> topTracks, List<DashboardActivity> activity) {}
record ExportPayload(byte[] bytes, String contentType) {}

@Service
class DashboardService {
    private final ProducerDashboardRepository repository;

    DashboardService(ProducerDashboardRepository repository) {
        this.repository = repository;
    }

    DashboardResponse producerDashboard(String producerId, OffsetDateTime from, OffsetDateTime to) {
        ProducerAggregateProjection totals = repository.producerTotals(producerId, from, to);
        List<DashboardTopTrack> topTracks = repository.producerTopTracks(producerId, from, to, 10).stream()
            .map(t -> new DashboardTopTrack(t.getTrackId(), t.getTitle(), t.getSalesCount(), t.getRevenue()))
            .toList();
        List<DashboardActivity> activity = repository.producerActivity(producerId, from, to).stream()
            .map(a -> new DashboardActivity(a.getDay(), a.getSalesCount(), a.getRevenue()))
            .toList();
        return new DashboardResponse(
            new DashboardSummary(zeroIfNull(totals.getSalesCount()), zeroMoneyIfNull(totals.getRevenue())),
            topTracks,
            activity
        );
    }

    DashboardResponse adminDashboard(OffsetDateTime from, OffsetDateTime to) {
        ProducerAggregateProjection totals = repository.adminTotals(from, to);
        List<DashboardTopTrack> topTracks = repository.adminTopTracks(from, to, 10).stream()
            .map(t -> new DashboardTopTrack(t.getTrackId(), t.getTitle(), t.getSalesCount(), t.getRevenue()))
            .toList();
        List<DashboardActivity> activity = repository.adminActivity(from, to).stream()
            .map(a -> new DashboardActivity(a.getDay(), a.getSalesCount(), a.getRevenue()))
            .toList();
        return new DashboardResponse(
            new DashboardSummary(zeroIfNull(totals.getSalesCount()), zeroMoneyIfNull(totals.getRevenue())),
            topTracks,
            activity
        );
    }

    ExportPayload exportCsv(DashboardResponse response, String scope, LocalDate from, LocalDate to) {
        StringBuilder builder = new StringBuilder();
        builder.append("scope,from,to,sales_count,revenue\n");
        builder.append(scope).append(',').append(from).append(',').append(to).append(',')
            .append(response.summary().salesCount()).append(',')
            .append(response.summary().revenue()).append("\n\n");

        builder.append("top_tracks\ntrack_id,title,sales_count,revenue\n");
        for (DashboardTopTrack row : response.topTracks()) {
            builder.append(row.trackId()).append(',')
                .append(escapeCsv(row.title())).append(',')
                .append(row.salesCount()).append(',')
                .append(row.revenue()).append('\n');
        }

        builder.append("\nactivity\nday,sales_count,revenue\n");
        for (DashboardActivity row : response.activity()) {
            builder.append(row.day()).append(',')
                .append(row.salesCount()).append(',')
                .append(row.revenue()).append('\n');
        }

        return new ExportPayload(builder.toString().getBytes(StandardCharsets.UTF_8), "text/csv");
    }

    ExportPayload exportXlsx(DashboardResponse response, String scope, LocalDate from, LocalDate to) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet summary = workbook.createSheet("Summary");
            Row header = summary.createRow(0);
            header.createCell(0).setCellValue("Scope");
            header.createCell(1).setCellValue("From");
            header.createCell(2).setCellValue("To");
            header.createCell(3).setCellValue("Sales count");
            header.createCell(4).setCellValue("Revenue");
            Row values = summary.createRow(1);
            values.createCell(0).setCellValue(scope);
            values.createCell(1).setCellValue(from.toString());
            values.createCell(2).setCellValue(to.toString());
            values.createCell(3).setCellValue(response.summary().salesCount());
            values.createCell(4).setCellValue(response.summary().revenue().doubleValue());

            Sheet topTracks = workbook.createSheet("Top tracks");
            Row topHeader = topTracks.createRow(0);
            topHeader.createCell(0).setCellValue("Track ID");
            topHeader.createCell(1).setCellValue("Title");
            topHeader.createCell(2).setCellValue("Sales count");
            topHeader.createCell(3).setCellValue("Revenue");
            for (int i = 0; i < response.topTracks().size(); i++) {
                DashboardTopTrack row = response.topTracks().get(i);
                Row sheetRow = topTracks.createRow(i + 1);
                sheetRow.createCell(0).setCellValue(row.trackId());
                sheetRow.createCell(1).setCellValue(row.title());
                sheetRow.createCell(2).setCellValue(row.salesCount());
                sheetRow.createCell(3).setCellValue(row.revenue().doubleValue());
            }

            Sheet activity = workbook.createSheet("Activity");
            Row activityHeader = activity.createRow(0);
            activityHeader.createCell(0).setCellValue("Day");
            activityHeader.createCell(1).setCellValue("Sales count");
            activityHeader.createCell(2).setCellValue("Revenue");
            for (int i = 0; i < response.activity().size(); i++) {
                DashboardActivity row = response.activity().get(i);
                Row sheetRow = activity.createRow(i + 1);
                sheetRow.createCell(0).setCellValue(row.day().toString());
                sheetRow.createCell(1).setCellValue(row.salesCount());
                sheetRow.createCell(2).setCellValue(row.revenue().doubleValue());
            }

            workbook.write(out);
            return new ExportPayload(
                out.toByteArray(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            );
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to export xlsx", ex);
        }
    }

    private Long zeroIfNull(Long value) {
        return value == null ? 0L : value;
    }

    private BigDecimal zeroMoneyIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return '"' + value.replace("\"", "\"\"") + '"';
        }
        return value;
    }
}

@RestController
@RequestMapping("/api/dashboard")
class DashboardController {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;

    private final DashboardService service;

    DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/producer")
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<DashboardResponse> producer(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetProducerId,
        @RequestParam String from,
        @RequestParam String to
    ) {
        LocalDate fromDate = LocalDate.parse(from, DATE_FORMATTER);
        LocalDate toDate = LocalDate.parse(to, DATE_FORMATTER);
        String producerId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetProducerId);
        return new ApiResponse<>(service.producerDashboard(producerId, startOfDay(fromDate), endOfDay(toDate)));
    }

    @GetMapping("/admin")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<DashboardResponse> admin(@RequestParam String from, @RequestParam String to) {
        LocalDate fromDate = LocalDate.parse(from, DATE_FORMATTER);
        LocalDate toDate = LocalDate.parse(to, DATE_FORMATTER);
        return new ApiResponse<>(service.adminDashboard(startOfDay(fromDate), endOfDay(toDate)));
    }

    @GetMapping("/producer/export")
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    ResponseEntity<byte[]> producerExport(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestParam(required = false) String targetProducerId,
        @RequestParam String from,
        @RequestParam String to,
        @RequestParam(defaultValue = "csv") String format
    ) {
        LocalDate fromDate = LocalDate.parse(from, DATE_FORMATTER);
        LocalDate toDate = LocalDate.parse(to, DATE_FORMATTER);
        String producerId = SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, targetProducerId);
        DashboardResponse data = service.producerDashboard(producerId, startOfDay(fromDate), endOfDay(toDate));
        return toExportResponse(data, "producer-" + producerId, fromDate, toDate, format);
    }

    @GetMapping("/admin/export")
    @AllowedRoles({AppRole.ADMIN})
    ResponseEntity<byte[]> adminExport(
        @RequestParam String from,
        @RequestParam String to,
        @RequestParam(defaultValue = "csv") String format
    ) {
        LocalDate fromDate = LocalDate.parse(from, DATE_FORMATTER);
        LocalDate toDate = LocalDate.parse(to, DATE_FORMATTER);
        DashboardResponse data = service.adminDashboard(startOfDay(fromDate), endOfDay(toDate));
        return toExportResponse(data, "admin", fromDate, toDate, format);
    }

    private ResponseEntity<byte[]> toExportResponse(
        DashboardResponse data,
        String scope,
        LocalDate from,
        LocalDate to,
        String format
    ) {
        boolean xlsx = "xlsx".equalsIgnoreCase(format);
        ExportPayload payload = xlsx
            ? service.exportXlsx(data, scope, from, to)
            : service.exportCsv(data, scope, from, to);
        String extension = xlsx ? "xlsx" : "csv";
        String filename = "dashboard-" + scope + "-" + from + "-" + to + "." + extension;

        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
            .contentType(MediaType.parseMediaType(payload.contentType()))
            .body(payload.bytes());
    }

    private OffsetDateTime startOfDay(LocalDate date) {
        return date.atStartOfDay().atOffset(ZoneOffset.UTC);
    }

    private OffsetDateTime endOfDay(LocalDate date) {
        return date.plusDays(1).atStartOfDay().minusNanos(1).atOffset(ZoneOffset.UTC);
    }
}
