package org.diplom.backend.vo;

import lombok.Builder;
import lombok.Data;
import org.apache.commons.io.FilenameUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Data
@Builder
public class FileWrapperVo {
    private final byte[] bytes;
    private final String fileName;
    private final String extension;
    private final String contentType;
    private final long size;

    public FileWrapperVo(MultipartFile file) throws IOException {
        this.bytes = file.getBytes();
        this.fileName = file.getOriginalFilename();
        this.contentType = file.getContentType();
        this.size = file.getSize();
        this.extension = FilenameUtils.getExtension(file.getOriginalFilename());
    }
}
