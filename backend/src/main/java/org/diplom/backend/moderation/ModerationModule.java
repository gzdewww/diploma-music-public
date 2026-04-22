package org.diplom.backend.moderation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.diplom.backend.tracks.TrackEntity;
import org.diplom.backend.tracks.TrackRepository;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Entity
@Table(name = "reports")
class ComplaintEntity {
    @Id
    public String id;
    @Column(name = "reporter_id")
    public String reporterId;
    @Column(name = "target_type")
    public String targetType;
    @Column(name = "target_id")
    public String targetId;
    public String reason;
    public String status;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}

@Entity
@Table(name = "moderation_tickets")
class ModerationTicketEntity {
    @Id
    public String id;
    @Column(name = "complaint_id")
    public String complaintId;
    public String status;
    public String priority;
    @Column(name = "assigned_moderator_id")
    public String assignedModeratorId;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
    @Column(name = "updated_at")
    public OffsetDateTime updatedAt;
}

@Entity
@Table(name = "admin_audit_logs")
class AdminAuditLogEntity {
    @Id
    public String id;
    @Column(name = "admin_id")
    public String adminId;
    public String action;
    @Column(name = "target_type")
    public String targetType;
    @Column(name = "target_id")
    public String targetId;
    public String reason;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}

@Entity
@Table(name = "user_moderation_states")
class UserModerationStateEntity {
    @Id
    @Column(name = "user_id")
    public String userId;
    public boolean blocked;
    @Column(name = "block_reason")
    public String blockReason;
    @Column(name = "updated_at")
    public OffsetDateTime updatedAt;
}

interface ComplaintRepository extends JpaRepository<ComplaintEntity, String> {}

interface ModerationTicketRepository extends JpaRepository<ModerationTicketEntity, String> {
    List<ModerationTicketEntity> findAllByStatusOrderByCreatedAtAsc(String status);
    List<ModerationTicketEntity> findAllByOrderByCreatedAtAsc();
}

interface AdminAuditLogRepository extends JpaRepository<AdminAuditLogEntity, String> {}

interface UserModerationStateRepository extends JpaRepository<UserModerationStateEntity, String> {}

record ComplaintCreateRequest(String reporterId, String targetType, String targetId, String reason) {}
record ComplaintDto(String id, String reporterId, String targetType, String targetId, String reason, String status, String createdAt) {}
record TicketDto(String id, String complaintId, String complaintTargetType, String complaintTargetId, String complaintReason,
                 String status, String priority, String assignedModeratorId, String createdAt) {}
record HideTrackRequest(String adminId, String reason) {}
record DeleteTrackRequest(String adminId, String reason) {}
record BlockUserRequest(String adminId, String reason) {}
record AdminActionResult(String status) {}

@Service
class ModerationService {
    private static final List<String> ALLOWED_TARGET_TYPES = List.of("TRACK", "PROFILE", "DEAL");

    private final ComplaintRepository complaintRepository;
    private final ModerationTicketRepository ticketRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final UserModerationStateRepository userModerationStateRepository;
    private final TrackRepository trackRepository;

    ModerationService(
        ComplaintRepository complaintRepository,
        ModerationTicketRepository ticketRepository,
        AdminAuditLogRepository auditLogRepository,
        UserModerationStateRepository userModerationStateRepository,
        TrackRepository trackRepository
    ) {
        this.complaintRepository = complaintRepository;
        this.ticketRepository = ticketRepository;
        this.auditLogRepository = auditLogRepository;
        this.userModerationStateRepository = userModerationStateRepository;
        this.trackRepository = trackRepository;
    }

    ComplaintDto createComplaint(ComplaintCreateRequest request) {
        String targetType = request.targetType() == null ? "" : request.targetType().trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_TARGET_TYPES.contains(targetType)) {
            throw new IncorrectFormatException("Unsupported targetType. Allowed: TRACK, PROFILE, DEAL");
        }

        ComplaintEntity complaint = new ComplaintEntity();
        complaint.id = UUID.randomUUID().toString();
        complaint.reporterId = request.reporterId();
        complaint.targetType = targetType;
        complaint.targetId = request.targetId();
        complaint.reason = request.reason();
        complaint.status = "OPEN";
        complaint.createdAt = OffsetDateTime.now();
        complaintRepository.save(complaint);

        ModerationTicketEntity ticket = new ModerationTicketEntity();
        ticket.id = UUID.randomUUID().toString();
        ticket.complaintId = complaint.id;
        ticket.status = "OPEN";
        ticket.priority = "NORMAL";
        ticket.createdAt = OffsetDateTime.now();
        ticket.updatedAt = ticket.createdAt;
        ticketRepository.save(ticket);

        return toComplaintDto(complaint);
    }

    List<TicketDto> listTickets(String status) {
        List<ModerationTicketEntity> tickets = status == null || status.isBlank()
            ? ticketRepository.findAllByOrderByCreatedAtAsc()
            : ticketRepository.findAllByStatusOrderByCreatedAtAsc(status.toUpperCase(Locale.ROOT));

        return tickets.stream().map(ticket -> {
            ComplaintEntity complaint = complaintRepository.findById(ticket.complaintId)
                .orElseThrow(() -> new EntityNotFoundException("Complaint not found: " + ticket.complaintId));
            return new TicketDto(
                ticket.id,
                ticket.complaintId,
                complaint.targetType,
                complaint.targetId,
                complaint.reason,
                ticket.status,
                ticket.priority,
                ticket.assignedModeratorId,
                ticket.createdAt.toString()
            );
        }).toList();
    }

    AdminActionResult hideTrack(String trackId, HideTrackRequest request) {
        TrackEntity track = trackRepository.findById(trackId)
            .orElseThrow(() -> new EntityNotFoundException("Track not found: " + trackId));
        track.setLifecycleStatus("HIDDEN");
        trackRepository.save(track);
        createAudit(request.adminId(), "TRACK_HIDE", "TRACK", trackId, request.reason());
        return new AdminActionResult("TRACK_HIDDEN");
    }

    AdminActionResult deleteTrack(String trackId, DeleteTrackRequest request) {
        TrackEntity track = trackRepository.findById(trackId)
            .orElseThrow(() -> new EntityNotFoundException("Track not found: " + trackId));
        trackRepository.delete(track);
        createAudit(request.adminId(), "TRACK_DELETE", "TRACK", trackId, request.reason());
        return new AdminActionResult("TRACK_DELETED");
    }

    AdminActionResult blockUser(String userId, BlockUserRequest request) {
        UserModerationStateEntity state = userModerationStateRepository.findById(userId)
            .orElseGet(() -> {
                UserModerationStateEntity entity = new UserModerationStateEntity();
                entity.userId = userId;
                return entity;
            });

        state.blocked = true;
        state.blockReason = request.reason();
        state.updatedAt = OffsetDateTime.now();
        userModerationStateRepository.save(state);

        createAudit(request.adminId(), "USER_BLOCK", "USER", userId, request.reason());
        return new AdminActionResult("USER_BLOCKED");
    }

    private ComplaintDto toComplaintDto(ComplaintEntity complaint) {
        return new ComplaintDto(
            complaint.id,
            complaint.reporterId,
            complaint.targetType,
            complaint.targetId,
            complaint.reason,
            complaint.status,
            complaint.createdAt.toString()
        );
    }

    private void createAudit(String adminId, String action, String targetType, String targetId, String reason) {
        AdminAuditLogEntity log = new AdminAuditLogEntity();
        log.id = UUID.randomUUID().toString();
        log.adminId = adminId;
        log.action = action;
        log.targetType = targetType;
        log.targetId = targetId;
        log.reason = reason;
        log.createdAt = OffsetDateTime.now();
        auditLogRepository.save(log);
    }
}

@RestController
@RequestMapping("/api/moderation")
class ModerationController {
    private final ModerationService moderationService;

    ModerationController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    @PostMapping("/complaints")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<ComplaintDto> createComplaint(@RequestBody ComplaintCreateRequest request) {
        return new ApiResponse<>(moderationService.createComplaint(request));
    }

    @GetMapping("/tickets")
    @AllowedRoles({AppRole.MODERATOR, AppRole.ADMIN})
    ApiResponse<List<TicketDto>> ticketQueue(@RequestParam(required = false) String status) {
        return new ApiResponse<>(moderationService.listTickets(status));
    }

    @PatchMapping("/tracks/{trackId}/hide")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<AdminActionResult> hideTrack(@PathVariable String trackId, @RequestBody HideTrackRequest request) {
        return new ApiResponse<>(moderationService.hideTrack(trackId, request));
    }

    @PatchMapping("/tracks/{trackId}/delete")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<AdminActionResult> deleteTrack(@PathVariable String trackId, @RequestBody DeleteTrackRequest request) {
        return new ApiResponse<>(moderationService.deleteTrack(trackId, request));
    }

    @PatchMapping("/users/{userId}/block")
    @AllowedRoles({AppRole.ADMIN})
    ApiResponse<AdminActionResult> blockUser(@PathVariable String userId, @RequestBody BlockUserRequest request) {
        return new ApiResponse<>(moderationService.blockUser(userId, request));
    }
}
