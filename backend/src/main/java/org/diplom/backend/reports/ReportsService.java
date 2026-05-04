package org.diplom.backend.reports;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class ReportsService {

    private final ReportRepository repo;

    ReportsService(ReportRepository repo) {
        this.repo = repo;
    }

    List<ReportDto> list() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    ReportDto create(ReportDto dto) {
        ReportEntity entity = new ReportEntity();
        entity.id = UUID.randomUUID().toString();
        entity.reporterId = dto.reporterId();
        entity.targetType = dto.targetType();
        entity.targetId = dto.targetId();
        entity.reason = dto.reason();
        entity.status = "OPEN";
        entity.createdAt = OffsetDateTime.now();
        repo.save(entity);
        return toDto(entity);
    }

    ReportDto updateStatus(String reportId, String status) {
        String normalizedStatus = status == null ? "" : status.trim().toUpperCase();
        if (!List.of("OPEN", "IN_REVIEW", "RESOLVED", "REJECTED").contains(normalizedStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported report status");
        }

        ReportEntity entity = repo.findById(reportId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        entity.status = normalizedStatus;
        repo.save(entity);
        return toDto(entity);
    }

    private ReportDto toDto(ReportEntity entity) {
        return new ReportDto(
            entity.id,
            entity.reporterId,
            entity.targetType,
            entity.targetId,
            entity.reason,
            entity.status,
            entity.createdAt.toString()
        );
    }
}
