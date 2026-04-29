package org.diplom.backend.vo;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class UserVo {
    private Long id;
    private String email;
    private String displayName;
    private String bio;
    private Boolean isVerified;
    private Boolean isDeleted;
    private BigDecimal tokenBalance;
    private OffsetDateTime createdAt;
    private OffsetDateTime lastUpdatedAt;
    private RoleVo role;
}
