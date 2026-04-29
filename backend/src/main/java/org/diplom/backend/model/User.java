package org.diplom.backend.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "user_table")
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    @Email(message = "Email is not correct")
    private String email;

    @Column(nullable = false, unique = true)
    private String displayName;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private Boolean isVerified;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private Boolean isDeleted;

    @Column(nullable = false, columnDefinition = "numeric(38, 2) default 0.00")
    @DecimalMin(value = "0.00", message = "Balance cannot be negative")
    private BigDecimal tokenBalance;

    @Column(nullable = false, columnDefinition = "timestamp(6) without time zone default current_timestamp")
    private OffsetDateTime createdAt;

    @Column(nullable = false, columnDefinition = "timestamp(6) without time zone default current_timestamp")
    private OffsetDateTime lastUpdatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;
}
