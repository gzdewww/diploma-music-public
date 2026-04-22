package org.diplom.backend.payouts;

import jakarta.persistence.*; import java.math.BigDecimal; import java.time.OffsetDateTime; import java.util.*;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.notifications.NotificationsService; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="payout_requests") class PayoutEntity { @Id public String id; public String producerId; public BigDecimal amount; public String status; public String note; public OffsetDateTime createdAt; }
interface PayoutRepository extends JpaRepository<PayoutEntity,String>{}
record PayoutDto(String id,String producerId,BigDecimal amount,String status,String note,String createdAt){}

@Service class PayoutsService { private final PayoutRepository repo; private final NotificationsService notificationsService; PayoutsService(PayoutRepository repo, NotificationsService notificationsService){this.repo=repo; this.notificationsService=notificationsService;}
 List<PayoutDto> list(String producerId){return repo.findAll().stream().filter(p->p.producerId.equals(producerId)).map(p->new PayoutDto(p.id,p.producerId,p.amount,p.status,p.note,p.createdAt.toString())).toList();}
 PayoutDto request(PayoutDto dto){PayoutEntity e=new PayoutEntity(); e.id=UUID.randomUUID().toString(); e.producerId=dto.producerId(); e.amount=dto.amount(); e.status="PENDING"; e.note=dto.note(); e.createdAt=OffsetDateTime.now(); repo.save(e); notificationsService.createAndDispatch(e.producerId,"PAYOUT","Заявка на выплату создана","Ваша заявка на вывод средств принята в обработку.","/studio/transactions"); return new PayoutDto(e.id,e.producerId,e.amount,e.status,e.note,e.createdAt.toString());}}

@RestController @RequestMapping("/api/payouts") class PayoutsController { private final PayoutsService service; PayoutsController(PayoutsService service){this.service=service;}
 @GetMapping @AllowedRoles({AppRole.PRODUCER,AppRole.ADMIN}) ApiResponse<List<PayoutDto>> list(@RequestParam String producerId){return new ApiResponse<>(service.list(producerId));}
 @PostMapping @AllowedRoles({AppRole.PRODUCER}) ApiResponse<PayoutDto> request(@RequestBody PayoutDto dto){return new ApiResponse<>(service.request(dto));}}
