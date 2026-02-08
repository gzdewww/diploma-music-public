package org.diplom.backend.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.diplom.backend.mapper.GenreListMapper;
import org.diplom.backend.mapper.GenreMapper;
import org.diplom.backend.model.Genre;
import org.diplom.backend.repository.GenreRepository;
import org.diplom.backend.vo.GenreVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class GenreServiceImpl implements GenreService {
    private final GenreRepository genreRepository;
    private final GenreMapper genreMapper;
    private final GenreListMapper genreListMapper;

    @Override
    public GenreVo createGenre(GenreVo newGenre) {
        newGenre.setId(null);
        return genreMapper.toVo(genreRepository.save(genreMapper.toModel(newGenre)));
    }

    @Override
    public GenreVo getGenreById(Long id) {
        if (id == null) {
            throw new RequiredParameterNotFoundException("Genre id cannot be null");
        }
        Genre genre = genreRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Genre with id " + id + " not found"));
        return genreMapper.toVo(genre);
    }

    @Override
    public List<GenreVo> getAllGenres() {
        return genreListMapper.toVoList(genreRepository.findAll());
    }

    @Override
    public GenreVo updateGenre(GenreVo upGenre) {
        if (upGenre.getName() == null) {
            throw new RequiredParameterNotFoundException("Genre name cannot be null");
        }
        return genreMapper.toVo(genreRepository.update(genreMapper.toModel(upGenre)));
    }

    @Override
    public boolean deleteGenreById(Long id) {
        return genreRepository.deleteById(id);
    }
}
