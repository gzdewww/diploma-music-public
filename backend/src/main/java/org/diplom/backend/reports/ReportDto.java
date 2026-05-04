package org.diplom.backend.reports;

import jakarta.validation.constraints.NotBlank;

record ReportDto(
    String id,
    @NotBlank String reporterId,
    @NotBlank String targetType,
    @NotBlank String targetId,
    @NotBlank String reason,
    String status,
    String createdAt
) {
}

record ReportCreateRequest(
    @NotBlank String targetType,
    @NotBlank String targetId,
    @NotBlank String reason
) {
}

record ReportStatusUpdateRequest(
    @NotBlank String status
) {
}
