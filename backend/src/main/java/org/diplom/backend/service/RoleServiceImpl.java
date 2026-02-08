package org.diplom.backend.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.diplom.backend.mapper.RoleListMapper;
import org.diplom.backend.mapper.RoleMapper;
import org.diplom.backend.model.Role;
import org.diplom.backend.repository.RoleRepository;
import org.diplom.backend.util.ValidateUtil;
import org.diplom.backend.vo.RoleVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class RoleServiceImpl implements RoleService {
    private final RoleRepository roleRepository;
    private final RoleMapper roleMapper;
    private final RoleListMapper roleListMapper;

    @Override
    public RoleVo createRole(RoleVo newRole) {
        newRole.setId(null);

        ValidateUtil.validateRoleName(newRole.getName());

        return roleMapper.toVo(roleRepository.save(roleMapper.toModel(newRole)));
    }

    @Override
    public RoleVo getRoleById(Long id) {
        if (id == null) {
            throw new RequiredParameterNotFoundException("Role id cannot be null");
        }
        Role role = roleRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Role with id " + id + " not found"));
        return roleMapper.toVo(role);
    }

    @Override
    public List<RoleVo> getAllRoles() {
        return roleListMapper.toVoList(roleRepository.findAll());
    }

    @Override
    public RoleVo updateRole(RoleVo upRole) {
        RoleVo roleVo = getRoleById(upRole.getId());

        if (!StringUtils.isBlank(upRole.getName())) {
            ValidateUtil.validateRoleName(upRole.getName());
            roleVo.setName(upRole.getName());
        }
        if (!StringUtils.isBlank(upRole.getDescription())) {
            roleVo.setDescription(upRole.getDescription());
        }

        return roleMapper.toVo(roleRepository.update(roleMapper.toModel(roleVo)));
    }

    @Override
    public boolean deleteRoleById(Long id) {
        return roleRepository.deleteById(id);
    }
}
