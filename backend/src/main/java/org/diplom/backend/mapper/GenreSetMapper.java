package org.diplom.backend.mapper;

import org.diplom.backend.model.Genre;
import org.diplom.backend.vo.GenreVo;
import org.mapstruct.Mapper;

import java.util.Set;

@Mapper(componentModel = "spring", uses = {GenreMapper.class})
public interface GenreSetMapper {
    Set<GenreVo> toVoSet(Set<Genre> genreSet);

    Set<Genre> toModelSet(Set<GenreVo> genreVoSet);
}
