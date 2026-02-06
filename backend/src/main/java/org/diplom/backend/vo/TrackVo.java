package org.diplom.backend.vo;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Date;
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
    private Date publishedAt;
    private Date createdAt;
    private Date lastUpdatedAt;
    private Set<GenreVo> genres;
    private UserVo producer;
}
