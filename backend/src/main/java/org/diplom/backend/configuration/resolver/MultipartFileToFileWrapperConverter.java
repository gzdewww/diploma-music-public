package org.diplom.backend.configuration.resolver;

import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.type.TypeFactory;
import org.springframework.core.convert.converter.Converter;
import org.diplom.backend.vo.FileWrapperVo;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Component
public class MultipartFileToFileWrapperConverter implements Converter<MultipartFile, FileWrapperVo> {

    @Override
    public FileWrapperVo convert(MultipartFile source) {
        try {
            return new FileWrapperVo(source);
        } catch (IOException e) {
            throw new IllegalArgumentException("Failed to convert file", e);
        }
    }
}
