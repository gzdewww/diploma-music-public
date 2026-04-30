package org.diplom.backend.tracks;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TrackRepository extends JpaRepository<TrackEntity, String> {
    boolean existsByPreviewSha256(String previewSha256);
}
