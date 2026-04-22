package org.diplom.backend.reports;

import jakarta.validation.Valid;
import java.util.List;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
class ReportsController {

    private final ReportsService service;

    ReportsController(ReportsService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.MODERATOR, AppRole.ADMIN})
    ApiResponse<List<ReportDto>> list() {
        return new ApiResponse<>(service.list());
    }

    @PostMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<ReportDto> create(@Valid @RequestBody ReportDto dto) {
        return new ApiResponse<>(service.create(dto));
    }
}
