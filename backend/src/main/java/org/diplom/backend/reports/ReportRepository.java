package org.diplom.backend.reports;

import org.springframework.data.jpa.repository.JpaRepository;

interface ReportRepository extends JpaRepository<ReportEntity, String> {
}
