package org.diplom.backend.vo;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.Set;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class TrackVo {
    private Long id;
    private String title;
    private Boolean isPublished;
    private Boolean isHidden;
    private Boolean isArchived;
    private OffsetDateTime publishedAt;
    private OffsetDateTime createdAt;
    private OffsetDateTime lastUpdatedAt;
    private Set<GenreVo> genres;
    private UserVo producer;
}
