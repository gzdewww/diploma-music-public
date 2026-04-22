package org.diplom.backend.licenses;

import jakarta.persistence.Entity; import jakarta.persistence.Id; import jakarta.persistence.Table;
import java.math.BigDecimal; import java.time.OffsetDateTime; import java.util.List; import java.util.UUID;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.AllowedRoles; import org.diplom.backend.security.AppRole;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="licenses") class LicenseEntity { @Id public String id; public String orderId; public String buyerId; public String trackId; public String licenseType; public BigDecimal price; public OffsetDateTime issuedAt; }
interface LicenseRepository extends JpaRepository<LicenseEntity, String> {}
record LicenseDto(String id, String orderId, String buyerId, String trackId, String licenseType, BigDecimal price, String issuedAt) {}

@Service class LicensesService {
 private final LicenseRepository repo; LicensesService(LicenseRepository repo){this.repo=repo;}
 List<LicenseDto> list(String buyerId){return repo.findAll().stream().filter(l->l.buyerId.equals(buyerId)).map(l->new LicenseDto(l.id,l.orderId,l.buyerId,l.trackId,l.licenseType,l.price,l.issuedAt.toString())).toList();}
 LicenseDto issue(LicenseDto dto){LicenseEntity e=new LicenseEntity(); e.id=UUID.randomUUID().toString(); e.orderId=dto.orderId(); e.buyerId=dto.buyerId(); e.trackId=dto.trackId(); e.licenseType=dto.licenseType(); e.price=dto.price(); e.issuedAt=OffsetDateTime.now(); repo.save(e); return new LicenseDto(e.id,e.orderId,e.buyerId,e.trackId,e.licenseType,e.price,e.issuedAt.toString());}
}

@RestController @RequestMapping("/api/licenses") class LicensesController {
 private final LicensesService service; LicensesController(LicensesService service){this.service=service;}
 @GetMapping @AllowedRoles({AppRole.BUYER,AppRole.ADMIN,AppRole.MODERATOR}) ApiResponse<List<LicenseDto>> list(@RequestParam String buyerId){return new ApiResponse<>(service.list(buyerId));}
 @PostMapping @AllowedRoles({AppRole.ADMIN,AppRole.PRODUCER}) ApiResponse<LicenseDto> issue(@RequestBody LicenseDto dto){return new ApiResponse<>(service.issue(dto));}
}
