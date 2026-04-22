package org.diplom.backend.comments;

import jakarta.validation.Valid;
import java.util.List;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/comments")
class CommentsController {

    private final CommentsService service;

    CommentsController(CommentsService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<CommentDto>> byTrack(@RequestParam String trackId) {
        return new ApiResponse<>(service.byTrack(trackId));
    }

    @PostMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<CommentDto> create(@Valid @RequestBody CommentDto dto) {
        return new ApiResponse<>(service.create(dto));
    }
}
