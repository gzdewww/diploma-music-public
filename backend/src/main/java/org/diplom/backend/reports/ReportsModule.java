package org.diplom.backend.reports;

import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.*;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="reports") class ReportEntity { @Id public String id; public String reporterId; public String targetType; public String targetId; public String reason; public String status; public OffsetDateTime createdAt; }
interface ReportRepository extends JpaRepository<ReportEntity,String>{}
record ReportDto(String id,String reporterId,String targetType,String targetId,String reason,String status,String createdAt){}

@Service class ReportsService { private final ReportRepository repo; ReportsService(ReportRepository repo){this.repo=repo;}
 List<ReportDto> list(){return repo.findAll().stream().map(r->new ReportDto(r.id,r.reporterId,r.targetType,r.targetId,r.reason,r.status,r.createdAt.toString())).toList();}
 ReportDto create(ReportDto dto){ReportEntity e=new ReportEntity(); e.id=UUID.randomUUID().toString(); e.reporterId=dto.reporterId(); e.targetType=dto.targetType(); e.targetId=dto.targetId(); e.reason=dto.reason(); e.status="OPEN"; e.createdAt=OffsetDateTime.now(); repo.save(e); return new ReportDto(e.id,e.reporterId,e.targetType,e.targetId,e.reason,e.status,e.createdAt.toString());}}

@RestController @RequestMapping("/api/reports") class ReportsController { private final ReportsService service; ReportsController(ReportsService service){this.service=service;}
 @GetMapping @AllowedRoles({AppRole.MODERATOR,AppRole.ADMIN}) ApiResponse<List<ReportDto>> list(){return new ApiResponse<>(service.list());}
 @PostMapping @AllowedRoles({AppRole.BUYER,AppRole.PRODUCER,AppRole.ADMIN}) ApiResponse<ReportDto> create(@RequestBody ReportDto dto){return new ApiResponse<>(service.create(dto));}}
