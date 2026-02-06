package org.diplom.backend.mapper;

import org.diplom.backend.model.Genre;
import org.diplom.backend.vo.GenreVo;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface GenreMapper {
    GenreVo toVo(Genre genre);

    Genre toModel(GenreVo genreVo);
}
