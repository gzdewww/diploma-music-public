package org.diplom.backend.repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import jakarta.persistence.TypedQuery;
import lombok.RequiredArgsConstructor;
import org.diplom.backend.model.Genre;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class GenreRepositoryImpl implements GenreRepository {
    private final EntityManager entityManager;

    @Override
    public Genre save(Genre entity) {
        entityManager.persist(entity);
        return entity;
    }

    @Override
    public Optional<Genre> findById(Long id) {
        TypedQuery<Genre> query = entityManager.createQuery("SELECT g FROM Genre g WHERE g.id = :id", Genre.class);
        query.setParameter("id", id);
        return Optional.ofNullable(query.getSingleResultOrNull());
    }

    @Override
    public List<Genre> findAll() {
        TypedQuery<Genre> query = entityManager.createQuery("SELECT g FROM Genre g", Genre.class);
        return query.getResultList();
    }

    @Override
    public Genre update(Genre entity) {
        return entityManager.merge(entity);
    }

    @Override
    public boolean deleteById(Long id) {
        Query query = entityManager.createQuery("DELETE FROM Genre g WHERE g.id = :id");
        query.setParameter("id", id);
        return query.executeUpdate() > 0;
    }
}
