package org.diplom.backend.tracks;

import java.util.List;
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
    public ApiResponse<List<TrackDtos.TrackSummary>> catalog(@RequestParam(required = false) String q) {
        return new ApiResponse<>(tracksService.getCatalog(q));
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
