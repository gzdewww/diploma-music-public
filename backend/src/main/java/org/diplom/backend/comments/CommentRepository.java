package org.diplom.backend.comments;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface CommentRepository extends JpaRepository<CommentEntity, String> {
    List<CommentEntity> findByTrackIdOrderByCreatedAtAsc(String trackId);
}
