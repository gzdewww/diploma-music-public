package org.diplom.backend.mapper;

import org.diplom.backend.model.Role;
import org.diplom.backend.vo.RoleVo;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface RoleMapper {
    RoleVo toVo(Role role);

    Role toModel(RoleVo roleVo);
}
