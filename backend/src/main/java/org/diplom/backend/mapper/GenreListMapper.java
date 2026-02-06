package org.diplom.backend.mapper;

import org.diplom.backend.model.Genre;
import org.diplom.backend.vo.GenreVo;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = {GenreMapper.class})
public interface GenreListMapper {
    List<GenreVo> toVoList(List<Genre> genreList);

    List<Genre> toModelList(List<GenreVo> genreVoList);
}
