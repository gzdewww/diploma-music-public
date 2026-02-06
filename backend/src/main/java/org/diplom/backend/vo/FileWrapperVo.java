package org.diplom.backend.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.apache.commons.io.FilenameUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FileWrapperVo {
    private byte[] bytes;
    private String fileName;
    private String extension;
    private String contentType;
    private long size;

    public FileWrapperVo(MultipartFile file) throws IOException {
        this.bytes = file.getBytes();
        this.fileName = file.getOriginalFilename();
        this.contentType = file.getContentType();
        this.size = file.getSize();
        this.extension = FilenameUtils.getExtension(file.getOriginalFilename());
    }
}
