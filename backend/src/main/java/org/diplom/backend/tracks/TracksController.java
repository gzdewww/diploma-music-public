package org.diplom.backend.tracks;

import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tracks")
public class TracksController {

    private final TracksService tracksService;

    public TracksController(TracksService tracksService) {
        this.tracksService = tracksService;
    }

    @GetMapping("/catalog")
    public ApiResponse<TrackDtos.CatalogPage> catalog(
        @RequestParam(required = false) Integer page,
        @RequestParam(required = false) Integer pageSize,
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String genre,
        @RequestParam(required = false) String sort,
        @RequestParam(required = false) Integer periodDays,
        @RequestParam(required = false) String producerName,
        @RequestParam(required = false) Integer bpmMin,
        @RequestParam(required = false) Integer bpmMax,
        @RequestParam(required = false) String keyQuery,
        @RequestParam(required = false) String uploadedFrom,
        @RequestParam(required = false) String uploadedTo,
        @RequestParam(required = false) Double priceMin,
        @RequestParam(required = false) Double priceMax
    ) {
        return new ApiResponse<>(
            tracksService.getCatalog(
                page,
                pageSize,
                q,
                genre,
                sort,
                periodDays,
                producerName,
                bpmMin,
                bpmMax,
                keyQuery,
                uploadedFrom,
                uploadedTo,
                priceMin,
                priceMax
            )
        );
    }

    @GetMapping("/{trackId}")
    public ApiResponse<TrackDtos.TrackSummary> byId(@PathVariable String trackId) {
        return new ApiResponse<>(tracksService.getById(trackId));
    }

    @GetMapping("/duplicate-preview")
    public ApiResponse<TrackDtos.TrackFileDuplicateResponse> duplicatePreview(@RequestParam String sha256) {
        return new ApiResponse<>(new TrackDtos.TrackFileDuplicateResponse(tracksService.hasDuplicatePreview(sha256)));
    }

    @PostMapping
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    public ApiResponse<TrackDtos.TrackSummary> create(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @RequestBody TrackDtos.TrackCreateRequest request
    ) {
        return new ApiResponse<>(tracksService.create(request, principal));
    }

    @PatchMapping("/{trackId}/lifecycle")
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    public ApiResponse<TrackDtos.TrackSummary> updateLifecycle(@PathVariable String trackId, @RequestBody TrackDtos.TrackLifecycleRequest request) {
        return new ApiResponse<>(tracksService.updateLifecycle(trackId, request.lifecycleStatus()));
    }
}
