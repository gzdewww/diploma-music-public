package org.diplom.backend.controller;

import lombok.RequiredArgsConstructor;
import org.diplom.backend.service.RoleService;
import org.diplom.backend.vo.RoleVo;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/roles")
public class RoleController {
    private final RoleService roleService;

    @PostMapping
    public ResponseEntity<RoleVo> createRole(@RequestBody RoleVo newRole) {
        return new ResponseEntity<>(roleService.createRole(newRole), HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoleVo> getRoleById(@PathVariable(name = "id") Long id) {
        return ResponseEntity.ok(roleService.getRoleById(id));
    }

    @GetMapping
    public ResponseEntity<List<RoleVo>> getAllRoles() {
        return ResponseEntity.ok(roleService.getAllRoles());
    }

    @PutMapping
    public ResponseEntity<RoleVo> updateRole(@RequestBody RoleVo upRole) {
        return new ResponseEntity<>(roleService.updateRole(upRole), HttpStatus.OK);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoleById(@PathVariable(name = "id") Long id) {
        if (roleService.deleteRoleById(id)) {
            return new ResponseEntity<>(HttpStatus.OK);
        }
        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }
}
