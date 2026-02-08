package org.diplom.backend.service;

import org.diplom.backend.vo.UserVo;

import java.util.List;

public interface UserService {
    UserVo createUser(UserVo newUser);

    UserVo getUserById(Long id);

    List<UserVo> getAllUsers();

    UserVo updateUser(UserVo upUser);

    boolean deleteUserById(Long id);
}
