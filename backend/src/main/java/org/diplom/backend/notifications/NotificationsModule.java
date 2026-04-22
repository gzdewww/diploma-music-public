package org.diplom.backend.notifications;

import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.*;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="notifications") class NotificationEntity { @Id public String id; public String userId; public String type; public String title; public String description; public String actionPath; public Boolean isRead; public OffsetDateTime createdAt; }
interface NotificationRepository extends JpaRepository<NotificationEntity,String>{}
record NotificationDto(String id,String userId,String type,String title,String description,String actionPath,Boolean isRead,String createdAt){}

@Service class NotificationsService { private final NotificationRepository repo; NotificationsService(NotificationRepository repo){this.repo=repo;}
 List<NotificationDto> list(String userId){return repo.findAll().stream().filter(n->n.userId.equals(userId)).map(n->new NotificationDto(n.id,n.userId,n.type,n.title,n.description,n.actionPath,n.isRead,n.createdAt.toString())).toList();}
 NotificationDto create(NotificationDto dto){NotificationEntity e=new NotificationEntity(); e.id=UUID.randomUUID().toString(); e.userId=dto.userId(); e.type=dto.type(); e.title=dto.title(); e.description=dto.description(); e.actionPath=dto.actionPath(); e.isRead=Boolean.FALSE; e.createdAt=OffsetDateTime.now(); repo.save(e); return new NotificationDto(e.id,e.userId,e.type,e.title,e.description,e.actionPath,e.isRead,e.createdAt.toString());}}

@RestController @RequestMapping("/api/notifications") class NotificationsController { private final NotificationsService service; NotificationsController(NotificationsService service){this.service=service;}
 @GetMapping @AllowedRoles({AppRole.BUYER,AppRole.PRODUCER,AppRole.ADMIN,AppRole.MODERATOR}) ApiResponse<List<NotificationDto>> list(@RequestParam String userId){return new ApiResponse<>(service.list(userId));}
 @PostMapping @AllowedRoles({AppRole.ADMIN,AppRole.MODERATOR}) ApiResponse<NotificationDto> create(@RequestBody NotificationDto dto){return new ApiResponse<>(service.create(dto));}}
