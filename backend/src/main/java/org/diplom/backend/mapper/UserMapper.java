package org.diplom.backend.mapper;

import org.diplom.backend.model.User;
import org.diplom.backend.vo.UserVo;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring", uses = {RoleMapper.class})
public interface UserMapper {
    UserVo toVo(User user);

    User toModel(UserVo user);
}
