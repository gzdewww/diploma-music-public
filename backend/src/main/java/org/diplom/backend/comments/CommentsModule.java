package org.diplom.backend.comments;

import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.*;
import org.diplom.backend.common.ApiResponse; import org.diplom.backend.security.*;
import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.stereotype.Service; import org.springframework.web.bind.annotation.*;

@Entity @Table(name="comments") class CommentEntity { @Id public String id; public String trackId; public String parentId; public String authorId; public String authorRole; public String content; public OffsetDateTime createdAt; }
interface CommentRepository extends JpaRepository<CommentEntity,String>{}
record CommentDto(String id,String trackId,String parentId,String authorId,String authorRole,String content,String createdAt){}

@Service class CommentsService { private final CommentRepository repo; CommentsService(CommentRepository repo){this.repo=repo;}
 List<CommentDto> byTrack(String trackId){return repo.findAll().stream().filter(c->c.trackId.equals(trackId)).map(c->new CommentDto(c.id,c.trackId,c.parentId,c.authorId,c.authorRole,c.content,c.createdAt.toString())).toList();}
 CommentDto create(CommentDto dto){CommentEntity e=new CommentEntity(); e.id=UUID.randomUUID().toString(); e.trackId=dto.trackId(); e.parentId=dto.parentId(); e.authorId=dto.authorId(); e.authorRole=dto.authorRole(); e.content=dto.content(); e.createdAt=OffsetDateTime.now(); repo.save(e); return new CommentDto(e.id,e.trackId,e.parentId,e.authorId,e.authorRole,e.content,e.createdAt.toString());}}

@RestController @RequestMapping("/api/comments") class CommentsController { private final CommentsService service; CommentsController(CommentsService service){this.service=service;}
 @GetMapping @AllowedRoles({AppRole.BUYER,AppRole.PRODUCER,AppRole.ADMIN,AppRole.MODERATOR}) ApiResponse<List<CommentDto>> byTrack(@RequestParam String trackId){return new ApiResponse<>(service.byTrack(trackId));}
 @PostMapping @AllowedRoles({AppRole.BUYER,AppRole.PRODUCER,AppRole.ADMIN}) ApiResponse<CommentDto> create(@RequestBody CommentDto dto){return new ApiResponse<>(service.create(dto));}}
