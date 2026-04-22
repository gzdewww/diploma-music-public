package org.diplom.backend.payouts;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

record PayoutDto(String id, String producerId, BigDecimal amount, String status, String note, String createdAt) {
}

record PayoutCreateRequest(
    @NotBlank String producerId,
    @NotNull @DecimalMin("1000") BigDecimal amount,
    String note
) {
}

record PayoutStatusUpdateRequest(@NotBlank String status, String note) {
}

record ProducerBalanceSnapshotDto(
    String producerId,
    BigDecimal creditedRevenue,
    BigDecimal pendingPayout,
    BigDecimal availablePayout,
    String updatedAt
) {
}
