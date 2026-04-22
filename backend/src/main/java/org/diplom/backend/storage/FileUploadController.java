package org.diplom.backend.storage;

import java.util.Map;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.diplom.backend.util.ValidateUtil;
import org.diplom.backend.vo.FileWrapperVo;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/files")
public class FileUploadController {

    private final StorageService storageService;

    public FileUploadController(StorageService storageService) {
        this.storageService = storageService;
    }

    @PostMapping("/upload")
    @AllowedRoles({AppRole.PRODUCER, AppRole.ADMIN})
    public ApiResponse<Map<String, Object>> upload(@RequestParam("file") MultipartFile multipartFile) throws Exception {
        FileWrapperVo file = new FileWrapperVo(multipartFile);
        ValidateUtil.validateUploadFile(file);
        String objectId = storageService.upload(file);
        return new ApiResponse<>(Map.of(
            "id", objectId,
            "fileName", file.getFileName(),
            "size", file.getSize(),
            "contentType", file.getContentType()
        ));
    }
}
