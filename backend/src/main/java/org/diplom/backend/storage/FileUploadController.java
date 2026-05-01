package org.diplom.backend.storage;

import java.util.Arrays;
import java.util.Map;
import org.apache.commons.io.FilenameUtils;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.diplom.backend.util.ValidateUtil;
import org.diplom.backend.vo.FileWrapperVo;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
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
        FileWrapperVo file = FileWrapperVo.builder()
            .fileName(multipartFile.getOriginalFilename())
            .contentType(multipartFile.getContentType())
            .size(multipartFile.getSize())
            .extension(FilenameUtils.getExtension(multipartFile.getOriginalFilename()))
            .build();
        ValidateUtil.validateUploadFile(file);
        String objectId = storageService.upload(file, multipartFile.getInputStream());
        return new ApiResponse<>(Map.of(
            "id", objectId,
            "fileName", file.getFileName(),
            "size", file.getSize(),
            "contentType", file.getContentType()
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<byte[]> getFile(
        @PathVariable String id,
        @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader
    ) {
        FileWrapperVo file = storageService.getFile(id);
        byte[] bytes = file.getBytes();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(file.getContentType()));
        headers.set(HttpHeaders.ACCEPT_RANGES, "bytes");
        headers.setContentDisposition(ContentDisposition.inline().filename(file.getFileName()).build());

        if (rangeHeader == null || !rangeHeader.startsWith("bytes=")) {
            headers.setContentLength(bytes.length);
            return ResponseEntity.ok().headers(headers).body(bytes);
        }

        Range range = parseRange(rangeHeader, bytes.length);
        if (range == null) {
            headers.set(HttpHeaders.CONTENT_RANGE, "bytes */" + bytes.length);
            return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE).headers(headers).build();
        }

        byte[] slice = Arrays.copyOfRange(bytes, range.start(), range.endInclusive() + 1);
        headers.set(HttpHeaders.CONTENT_RANGE, "bytes " + range.start() + "-" + range.endInclusive() + "/" + bytes.length);
        headers.setContentLength(slice.length);
        return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT).headers(headers).body(slice);
    }

    private Range parseRange(String rangeHeader, int length) {
        String rawRange = rangeHeader.substring("bytes=".length()).trim();
        String[] parts = rawRange.split("-", 2);

        if (parts.length == 0 || length <= 0) {
            return null;
        }

        try {
            long start;
            long end;

            if (parts[0].isBlank()) {
                long suffixLength = Long.parseLong(parts.length > 1 ? parts[1] : "");
                if (suffixLength <= 0) {
                    return null;
                }
                start = Math.max(0, length - suffixLength);
                end = length - 1L;
            } else {
                start = Long.parseLong(parts[0]);
                end = parts.length > 1 && !parts[1].isBlank() ? Long.parseLong(parts[1]) : length - 1L;
            }

            if (start < 0 || end < start || start >= length) {
                return null;
            }

            return new Range((int) start, (int) Math.min(end, length - 1L));
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private record Range(int start, int endInclusive) {}
}
