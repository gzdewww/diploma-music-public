package org.diplom.backend.controller;

import lombok.RequiredArgsConstructor;
import org.diplom.backend.service.GenreService;
import org.diplom.backend.vo.GenreVo;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/genres")
public class GenreController {
    private final GenreService genreService;

    @PostMapping
    public ResponseEntity<GenreVo> createGenre(@RequestBody GenreVo newGenre) {
        return new ResponseEntity<>(genreService.createGenre(newGenre), HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<GenreVo> getGenreById(@PathVariable(name = "id") Long id) {
        return ResponseEntity.ok(genreService.getGenreById(id));
    }

    @GetMapping
    public ResponseEntity<List<GenreVo>> getAllGenres() {
        return ResponseEntity.ok(genreService.getAllGenres());
    }

    @PutMapping
    public ResponseEntity<GenreVo> updateGenre(@RequestBody GenreVo upGenre) {
        return ResponseEntity.ok(genreService.updateGenre(upGenre));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGenreById(@PathVariable(name = "id") Long id) {
        if (genreService.deleteGenreById(id)) {
            return new ResponseEntity<>(HttpStatus.OK);
        }
        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }
}
