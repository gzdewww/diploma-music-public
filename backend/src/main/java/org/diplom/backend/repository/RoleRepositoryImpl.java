package org.diplom.backend.repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import jakarta.persistence.TypedQuery;
import lombok.RequiredArgsConstructor;
import org.diplom.backend.model.Role;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class RoleRepositoryImpl implements RoleRepository {
    private final EntityManager entityManager;

    @Override
    public Role save(Role entity) {
        entityManager.persist(entity);
        return entity;
    }

    @Override
    public Optional<Role> findById(Long id) {
        TypedQuery<Role> query = entityManager.createQuery("SELECT r FROM Role r WHERE r.id = :id", Role.class);
        query.setParameter("id", id);
        return Optional.ofNullable(query.getSingleResultOrNull());
    }

    @Override
    public List<Role> findAll() {
        TypedQuery<Role> query = entityManager.createQuery("SELECT r FROM Role r", Role.class);
        return query.getResultList();
    }

    @Override
    public Role update(Role entity) {
        return entityManager.merge(entity);
    }

    @Override
    public boolean deleteById(Long id) {
        Query query = entityManager.createQuery("DELETE FROM Role r WHERE r.id = :id");
        query.setParameter("id", id);
        return query.executeUpdate() > 0;
    }
}
