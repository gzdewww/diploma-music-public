package org.diplom.backend.comments;

import jakarta.validation.constraints.NotBlank;

record CommentDto(
    String id,
    @NotBlank String trackId,
    String parentId,
    @NotBlank String authorId,
    @NotBlank String authorRole,
    @NotBlank String content,
    String createdAt
) {
}

record CommentCreateRequest(
    @NotBlank String trackId,
    String parentId,
    @NotBlank String content
) {
}
