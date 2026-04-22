package org.diplom.backend.transactions;

import jakarta.persistence.*; import java.math.BigDecimal; import java.time.OffsetDateTime; import java.util.*;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="transactions") class TransactionEntity { @Id public String id; public String userId; public String type; public String direction; public BigDecimal amount; public String status; public String note; public OffsetDateTime createdAt; }
interface TransactionRepository extends JpaRepository<TransactionEntity,String>{}
record TransactionDto(String id,String userId,String type,String direction,BigDecimal amount,String status,String note,String createdAt){}

@Service class TransactionsService { private final TransactionRepository repo; TransactionsService(TransactionRepository repo){this.repo=repo;}
 List<TransactionDto> list(String userId){return repo.findAll().stream().filter(t->t.userId.equals(userId)).map(t->new TransactionDto(t.id,t.userId,t.type,t.direction,t.amount,t.status,t.note,t.createdAt.toString())).toList();}
 TransactionDto create(TransactionDto dto){TransactionEntity e=new TransactionEntity(); e.id=UUID.randomUUID().toString(); e.userId=dto.userId(); e.type=dto.type(); e.direction=dto.direction(); e.amount=dto.amount(); e.status=dto.status(); e.note=dto.note(); e.createdAt=OffsetDateTime.now(); repo.save(e); return new TransactionDto(e.id,e.userId,e.type,e.direction,e.amount,e.status,e.note,e.createdAt.toString());}}

@RestController @RequestMapping("/api/transactions") class TransactionsController { private final TransactionsService service; TransactionsController(TransactionsService service){this.service=service;}
 @GetMapping @AllowedRoles({AppRole.BUYER,AppRole.PRODUCER,AppRole.ADMIN}) ApiResponse<List<TransactionDto>> list(@RequestParam String userId){return new ApiResponse<>(service.list(userId));}
 @PostMapping @AllowedRoles({AppRole.ADMIN}) ApiResponse<TransactionDto> create(@RequestBody TransactionDto dto){return new ApiResponse<>(service.create(dto));}}
