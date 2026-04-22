package org.diplom.backend.tracks;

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
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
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
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    public ApiResponse<TrackDtos.TrackSummary> byId(@PathVariable String trackId) {
        return new ApiResponse<>(tracksService.getById(trackId));
    }

    @PostMapping
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    public ApiResponse<TrackDtos.TrackSummary> create(@RequestBody TrackDtos.TrackCreateRequest request) {
        return new ApiResponse<>(tracksService.create(request));
    }

    @PatchMapping("/{trackId}/lifecycle")
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    public ApiResponse<TrackDtos.TrackSummary> updateLifecycle(@PathVariable String trackId, @RequestBody TrackDtos.TrackLifecycleRequest request) {
        return new ApiResponse<>(tracksService.updateLifecycle(trackId, request.lifecycleStatus()));
    }
}
