package org.diplom.backend.catalog;

import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.diplom.backend.tracks.TracksService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/catalog")
public class CatalogController {

    private final TracksService tracksService;

    public CatalogController(TracksService tracksService) {
        this.tracksService = tracksService;
    }

    @GetMapping("/search")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    public ApiResponse<?> search(@RequestParam(required = false) String q) {
        return new ApiResponse<>(tracksService.getCatalog(
            null, null, q, null, null, null, null, null, null, null, null, null, null, null
        ));
    }
}
