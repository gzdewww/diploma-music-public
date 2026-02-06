package org.diplom.backend.mapper;

import org.diplom.backend.model.Role;
import org.diplom.backend.vo.RoleVo;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = {RoleMapper.class})
public interface RoleListMapper {
    List<RoleVo> toVoList(List<Role> roleList);

    List<Role> toModelList(List<RoleVo> roleVoList);
}
