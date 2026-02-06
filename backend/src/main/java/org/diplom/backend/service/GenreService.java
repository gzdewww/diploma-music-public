package org.diplom.backend.service;

import org.diplom.backend.vo.GenreVo;

import java.util.List;

public interface GenreService {
    GenreVo createGenre(GenreVo newGenre);

    GenreVo getGenreById(Long id);

    List<GenreVo> getAllGenres();

    GenreVo updateGenre(GenreVo upGenre);

    boolean deleteGenreById(Long id);
}
