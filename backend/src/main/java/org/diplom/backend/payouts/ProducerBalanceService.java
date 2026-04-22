package org.diplom.backend.payouts;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;

@Entity
@Table(name = "producer_balance_snapshots")
class ProducerBalanceSnapshotEntity {
    @Id public String producerId;
    public BigDecimal creditedRevenue;
    public BigDecimal pendingPayout;
    public BigDecimal availablePayout;
    public OffsetDateTime updatedAt;
}

interface ProducerBalanceSnapshotRepository extends JpaRepository<ProducerBalanceSnapshotEntity, String> {}

@Service
public class ProducerBalanceService {
    private final ProducerBalanceSnapshotRepository repo;

    public ProducerBalanceService(ProducerBalanceSnapshotRepository repo) {
        this.repo = repo;
    }

    public ProducerBalanceSnapshotEntity getOrCreateSnapshot(String producerId) {
        return repo.findById(producerId).orElseGet(() -> {
            ProducerBalanceSnapshotEntity e = new ProducerBalanceSnapshotEntity();
            e.producerId = producerId;
            e.creditedRevenue = BigDecimal.ZERO;
            e.pendingPayout = BigDecimal.ZERO;
            e.availablePayout = BigDecimal.ZERO;
            e.updatedAt = OffsetDateTime.now();
            return repo.save(e);
        });
    }

    public void creditRevenue(String producerId, BigDecimal amount) {
        ProducerBalanceSnapshotEntity e = getOrCreateSnapshot(producerId);
        e.creditedRevenue = e.creditedRevenue.add(amount);
        e.availablePayout = e.availablePayout.add(amount);
        e.updatedAt = OffsetDateTime.now();
        repo.save(e);
    }

    public void reservePendingPayout(String producerId, BigDecimal amount) {
        ProducerBalanceSnapshotEntity e = getOrCreateSnapshot(producerId);
        e.pendingPayout = e.pendingPayout.add(amount);
        e.availablePayout = e.availablePayout.subtract(amount).max(BigDecimal.ZERO);
        e.updatedAt = OffsetDateTime.now();
        repo.save(e);
    }

    public void releasePendingPayout(String producerId, BigDecimal amount) {
        ProducerBalanceSnapshotEntity e = getOrCreateSnapshot(producerId);
        e.pendingPayout = e.pendingPayout.subtract(amount).max(BigDecimal.ZERO);
        e.availablePayout = e.availablePayout.add(amount);
        e.updatedAt = OffsetDateTime.now();
        repo.save(e);
    }

    public void completePaidPayout(String producerId, BigDecimal amount) {
        ProducerBalanceSnapshotEntity e = getOrCreateSnapshot(producerId);
        e.pendingPayout = e.pendingPayout.subtract(amount).max(BigDecimal.ZERO);
        e.updatedAt = OffsetDateTime.now();
        repo.save(e);
    }

    public ProducerBalanceSnapshotDto toDto(ProducerBalanceSnapshotEntity e) {
        return new ProducerBalanceSnapshotDto(
            e.producerId,
            e.creditedRevenue,
            e.pendingPayout,
            e.availablePayout,
            e.updatedAt.toString()
        );
    }
}
