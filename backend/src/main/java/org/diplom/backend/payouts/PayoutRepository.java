package org.diplom.backend.payouts;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface PayoutRepository extends JpaRepository<PayoutRequestEntity, String> {
    List<PayoutRequestEntity> findByProducerIdOrderByCreatedAtDesc(String producerId);
}
