package org.diplom.backend.mapper;

import org.diplom.backend.model.User;
import org.diplom.backend.vo.UserVo;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = {UserMapper.class})
public interface UserListMapper {
    List<UserVo> toVoList(List<User> userList);

    List<User> toModelList(List<UserVo> userVoList);
}
