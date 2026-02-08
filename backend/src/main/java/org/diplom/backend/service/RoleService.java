package org.diplom.backend.service;

import org.diplom.backend.vo.RoleVo;

import java.util.List;

public interface RoleService {
    RoleVo createRole(RoleVo newRole);

    RoleVo getRoleById(Long id);

    List<RoleVo> getAllRoles();

    RoleVo updateRole(RoleVo upRole);

    boolean deleteRoleById(Long id);
}
