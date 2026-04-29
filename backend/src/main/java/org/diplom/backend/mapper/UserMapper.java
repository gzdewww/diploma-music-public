package org.diplom.backend.mapper;

import org.diplom.backend.model.User;
import org.diplom.backend.vo.UserVo;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {RoleMapper.class}, imports = java.time.OffsetDateTime.class)
public interface UserMapper {
    UserVo toVo(User user);

    @Mapping(target = "isVerified", constant = "false")
    @Mapping(target = "isDeleted", constant = "false")
    @Mapping(target = "tokenBalance", constant = "0")
    @Mapping(target = "createdAt", expression = "java(OffsetDateTime.now())")
    @Mapping(target = "lastUpdatedAt", expression = "java(OffsetDateTime.now())")
    User toModel(UserVo user);
}
