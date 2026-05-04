package org.diplom.backend.users;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

record UserRoleDto(int id, String name, String description) {}

record UserDto(
    String id,
    String email,
    String displayName,
    String bio,
    boolean isVerified,
    boolean isDeleted,
    boolean isBlocked,
    String blockedReason,
    BigDecimal tokenBalance,
    String createdAt,
    String lastUpdatedAt,
    UserRoleDto role
) {}

record UserProfileSocialsDto(
    String website,
    String instagram,
    String youtube,
    String soundcloud,
    String telegram
) {}

record UserProfileDto(
    String userId,
    String displayName,
    AppRole role,
    String bio,
    String avatarUrl,
    UserProfileSocialsDto socials,
    String verificationStatus,
    String verificationNote,
    boolean isBlocked,
    String blockedAt,
    String blockedReason,
    AppRole blockedByRole,
    String updatedAt,
    List<String> aliases
) {}

record UserProfilePatchRequest(
    String displayName,
    String bio,
    String avatarUrl,
    UserProfileSocialsDto socials
) {}

record VerificationReviewRequest(String status, String note) {}
record UserModerationRequest(boolean isBlocked, String reason, AppRole actorRole) {}

@Service
class UserProfilesService {
    private final JdbcTemplate jdbcTemplate;

    UserProfilesService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    List<UserDto> listUsers() {
        return jdbcTemplate.query(
            """
            select
              cast(u.id as varchar) as id,
              u.email,
              u.display_name,
              u.bio,
              u.is_verified,
              u.created_at,
              u.updated_at,
              u.role,
              coalesce(m.blocked, false) as blocked,
              m.block_reason,
              coalesce(sum(
                case when l.direction = 'CREDIT' then l.amount
                     when l.direction = 'DEBIT' then -l.amount
                     else 0
                end
              ), 0) as token_balance
            from auth_users u
            left join ledger_transactions l
              on l.user_id = cast(u.id as varchar) and l.status = 'COMPLETED'
            left join user_moderation_states m
              on m.user_id = cast(u.id as varchar)
            group by u.id, u.email, u.display_name, u.bio, u.is_verified, u.created_at, u.updated_at, u.role, m.blocked, m.block_reason
            order by u.created_at desc
            """,
            (rs, rowNum) -> new UserDto(
                rs.getString("id"),
                rs.getString("email"),
                rs.getString("display_name"),
                rs.getString("bio"),
                rs.getBoolean("is_verified"),
                false,
                rs.getBoolean("blocked"),
                rs.getString("block_reason"),
                rs.getBigDecimal("token_balance"),
                toOffsetDateTimeString(rs, "created_at"),
                toOffsetDateTimeString(rs, "updated_at"),
                toRoleDto(AppRole.valueOf(rs.getString("role")))
            )
        );
    }

    UserProfileDto getProfile(String userId) {
        return jdbcTemplate.query(
            """
            select
              cast(u.id as varchar) as id,
              u.display_name,
              u.role,
              u.bio,
              u.avatar_url,
              u.website_url,
              u.instagram_url,
              u.youtube_url,
              u.soundcloud_url,
              u.telegram_url,
              coalesce(u.verification_status, case when u.is_verified then 'VERIFIED' else 'UNVERIFIED' end) as verification_status,
              u.verification_note,
              u.updated_at,
              coalesce(m.blocked, false) as blocked,
              m.block_reason,
              m.updated_at as moderation_updated_at
            from auth_users u
            left join user_moderation_states m on m.user_id = cast(u.id as varchar)
            where cast(u.id as varchar) = ?
            """,
            rs -> {
                if (!rs.next()) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User profile not found");
                }
                return toProfileDto(rs);
            },
            userId
        );
    }

    UserProfileDto getPublicProfile(String identity) {
        String cleanedIdentity = cleanNullable(identity);
        if (cleanedIdentity == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User profile not found");
        }

        return jdbcTemplate.query(
            """
            select
              cast(u.id as varchar) as id,
              u.display_name,
              u.role,
              u.bio,
              u.avatar_url,
              u.website_url,
              u.instagram_url,
              u.youtube_url,
              u.soundcloud_url,
              u.telegram_url,
              coalesce(u.verification_status, case when u.is_verified then 'VERIFIED' else 'UNVERIFIED' end) as verification_status,
              u.verification_note,
              u.updated_at,
              coalesce(m.blocked, false) as blocked,
              m.block_reason,
              m.updated_at as moderation_updated_at
            from auth_users u
            left join user_moderation_states m on m.user_id = cast(u.id as varchar)
            where cast(u.id as varchar) = ? or lower(u.display_name) = lower(?)
            """,
            rs -> {
                if (!rs.next()) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User profile not found");
                }
                return toProfileDto(rs);
            },
            cleanedIdentity,
            cleanedIdentity
        );
    }

    UserProfileDto updateProfile(String userId, UserProfilePatchRequest request) {
        UserProfileDto current = getProfile(userId);
        String displayName = cleanOrDefault(request.displayName(), current.displayName());
        String bio = cleanOrDefault(request.bio(), current.bio());
        String avatarUrl = cleanNullable(request.avatarUrl());
        UserProfileSocialsDto socials = request.socials() == null ? current.socials() : request.socials();

        jdbcTemplate.update(
            """
            update auth_users
            set display_name = ?,
                bio = ?,
                avatar_url = ?,
                website_url = ?,
                instagram_url = ?,
                youtube_url = ?,
                soundcloud_url = ?,
                telegram_url = ?,
                updated_at = now()
            where cast(id as varchar) = ?
            """,
            displayName,
            bio,
            avatarUrl,
            cleanNullable(socials.website()),
            cleanNullable(socials.instagram()),
            cleanNullable(socials.youtube()),
            cleanNullable(socials.soundcloud()),
            cleanNullable(socials.telegram()),
            userId
        );
        return getProfile(userId);
    }

    UserProfileDto requestVerification(String userId) {
        jdbcTemplate.update(
            """
            update auth_users
            set verification_status = case when is_verified then 'VERIFIED' else 'PENDING' end,
                verification_note = null,
                updated_at = now()
            where cast(id as varchar) = ?
            """,
            userId
        );
        return getProfile(userId);
    }

    UserProfileDto reviewVerification(String userId, VerificationReviewRequest request) {
        String status = request.status() == null ? "" : request.status().trim().toUpperCase();
        if (!List.of("VERIFIED", "REJECTED").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported verification status");
        }

        jdbcTemplate.update(
            """
            update auth_users
            set verification_status = ?,
                verification_note = ?,
                is_verified = ?,
                updated_at = now()
            where cast(id as varchar) = ?
            """,
            status,
            cleanNullable(request.note()),
            "VERIFIED".equals(status),
            userId
        );
        return getProfile(userId);
    }

    UserProfileDto setBlockedState(String userId, UserModerationRequest request) {
        if (request.isBlocked()) {
            jdbcTemplate.update(
                """
                insert into user_moderation_states (user_id, blocked, block_reason, updated_at)
                values (?, true, ?, now())
                on conflict (user_id) do update
                  set blocked = true,
                      block_reason = excluded.block_reason,
                      updated_at = now()
                """,
                userId,
                cleanNullable(request.reason())
            );
        } else {
            jdbcTemplate.update(
                """
                insert into user_moderation_states (user_id, blocked, block_reason, updated_at)
                values (?, false, null, now())
                on conflict (user_id) do update
                  set blocked = false,
                      block_reason = null,
                      updated_at = now()
                """,
                userId
            );
        }
        return getProfile(userId);
    }

    private UserProfileDto toProfileDto(ResultSet rs) throws SQLException {
        AppRole role = AppRole.valueOf(rs.getString("role"));
        String displayName = rs.getString("display_name");
        boolean isBlocked = rs.getBoolean("blocked");
        return new UserProfileDto(
            rs.getString("id"),
            displayName,
            role,
            nullToEmpty(rs.getString("bio")),
            rs.getString("avatar_url"),
            new UserProfileSocialsDto(
                nullToEmpty(rs.getString("website_url")),
                nullToEmpty(rs.getString("instagram_url")),
                nullToEmpty(rs.getString("youtube_url")),
                nullToEmpty(rs.getString("soundcloud_url")),
                nullToEmpty(rs.getString("telegram_url"))
            ),
            rs.getString("verification_status"),
            rs.getString("verification_note"),
            isBlocked,
            isBlocked ? toOffsetDateTimeString(rs, "moderation_updated_at") : null,
            rs.getString("block_reason"),
            null,
            toOffsetDateTimeString(rs, "updated_at"),
            List.of(displayName)
        );
    }

    private UserRoleDto toRoleDto(AppRole role) {
        return new UserRoleDto(role.ordinal() + 1, role.name(), role.name());
    }

    private String toOffsetDateTimeString(ResultSet rs, String column) throws SQLException {
        OffsetDateTime value = rs.getObject(column, OffsetDateTime.class);
        return value == null ? null : value.toString();
    }

    private String cleanNullable(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String cleanOrDefault(String value, String defaultValue) {
        String cleaned = cleanNullable(value);
        return cleaned == null ? defaultValue : cleaned;
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }
}

@RestController
@RequestMapping("/api/users")
class UserProfilesController {
    private final UserProfilesService service;

    UserProfilesController(UserProfilesService service) {
        this.service = service;
    }

    @GetMapping
    @AllowedRoles({AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<UserDto>> listUsers() {
        return new ApiResponse<>(service.listUsers());
    }

    @GetMapping("/public-profiles/{identity}")
    ApiResponse<UserProfileDto> getPublicProfile(@PathVariable String identity) {
        return new ApiResponse<>(service.getPublicProfile(identity));
    }

    @GetMapping("/{userId}/profile")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<UserProfileDto> getProfile(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @PathVariable String userId
    ) {
        requireSelfOrStaff(principal, userId);
        return new ApiResponse<>(service.getProfile(userId));
    }

    @PatchMapping("/{userId}/profile")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<UserProfileDto> updateProfile(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @PathVariable String userId,
        @RequestBody UserProfilePatchRequest request
    ) {
        requireSelfOrStaff(principal, userId);
        return new ApiResponse<>(service.updateProfile(userId, request));
    }

    @PostMapping("/{userId}/verification-request")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER})
    ApiResponse<UserProfileDto> requestVerification(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @PathVariable String userId
    ) {
        if (!SessionPrincipalHelper.principalId(principal).equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to this profile");
        }
        return new ApiResponse<>(service.requestVerification(userId));
    }

    @PatchMapping("/{userId}/verification")
    @AllowedRoles({AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<UserProfileDto> reviewVerification(
        @PathVariable String userId,
        @RequestBody VerificationReviewRequest request
    ) {
        return new ApiResponse<>(service.reviewVerification(userId, request));
    }

    @PatchMapping("/{userId}/moderation")
    @AllowedRoles({AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<UserProfileDto> setBlockedState(
        @PathVariable String userId,
        @RequestBody UserModerationRequest request
    ) {
        return new ApiResponse<>(service.setBlockedState(userId, request));
    }

    private void requireSelfOrStaff(SessionPrincipal principal, String userId) {
        if (principal.getRole() == AppRole.ADMIN || principal.getRole() == AppRole.MODERATOR) {
            return;
        }
        if (!SessionPrincipalHelper.principalId(principal).equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to this profile");
        }
    }
}
