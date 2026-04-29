package org.diplom.backend.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.diplom.backend.mapper.UserListMapper;
import org.diplom.backend.mapper.UserMapper;
import org.diplom.backend.model.User;
import org.diplom.backend.repository.UserRepository;
import org.diplom.backend.util.ValidateUtil;
import org.diplom.backend.vo.UserVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final UserListMapper userListMapper;
    private final RoleService roleService;

    //todo: непонятно нужно ли возвращать всю роль или только его id
    @Override
    public UserVo createUser(UserVo newUser) {
        newUser.setId(null);

        ValidateUtil.validateUserDisplayName(newUser.getDisplayName());

        return getUserById(userMapper.toVo(userRepository.save(userMapper.toModel(newUser))).getId());
    }

    @Override
    public UserVo getUserById(Long id) {
        if (id == null) {
            throw new RequiredParameterNotFoundException("User id cannot be null");
        }
        User user = userRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("User with id " + id + " not found"));
        return userMapper.toVo(user);
    }

    @Override
    public List<UserVo> getAllUsers() {
        return userListMapper.toVoList(userRepository.findAll());
    }

    //todo: можно ли менять email?
    // при добавлении security дать возможность менять некоторые поля только админу
    @Override
    public UserVo updateUser(UserVo upUser) {
        UserVo userVo = getUserById(upUser.getId());

        if (upUser.getDisplayName() != null) {
            ValidateUtil.validateUserDisplayName(upUser.getDisplayName());
            userVo.setDisplayName(upUser.getDisplayName());
        }
        if (upUser.getBio() != null) {
            userVo.setBio(upUser.getBio());
        }
        if (upUser.getIsVerified() != null) {
            userVo.setIsVerified(upUser.getIsVerified());
        }
        if (upUser.getIsDeleted() != null) {
            userVo.setIsDeleted(upUser.getIsDeleted());
        }
        if (upUser.getTokenBalance() != null) {
            userVo.setTokenBalance(upUser.getTokenBalance());
        }
        if (upUser.getCreatedAt() != null) {
            userVo.setCreatedAt(upUser.getCreatedAt());
        }
        if (upUser.getLastUpdatedAt() != null) {
            userVo.setLastUpdatedAt(upUser.getLastUpdatedAt());
        } else {
            userVo.setLastUpdatedAt(OffsetDateTime.now());
        }
        if (upUser.getRole() != null && upUser.getRole().getId() != null) {
            userVo.setRole(roleService.getRoleById(upUser.getRole().getId()));
        }

        return userMapper.toVo(userRepository.update(userMapper.toModel(userVo)));
    }

    //todo: исправить
    @Override
    public boolean deleteUserById(Long id) {
        Optional<User> user = userRepository.findById(id);
        if (user.isPresent() && !user.get().getIsDeleted()) {
            user.get().setIsDeleted(true);
            updateUser(userMapper.toVo(user.get()));
            return true;
        }
        return false;
    }
}
