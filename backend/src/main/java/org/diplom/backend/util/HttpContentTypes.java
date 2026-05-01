package org.diplom.backend.util;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;

import java.util.Arrays;

@Getter
@RequiredArgsConstructor
public enum HttpContentTypes {
    WAV("wav", "audio/x-wav", FileTypeEnum.AUDIO),
    MP3("mp3", "audio/mpeg", FileTypeEnum.AUDIO),
    ZIP("zip", "application/zip", FileTypeEnum.OTHER),
    JPG("jpg", "image/jpeg", FileTypeEnum.OTHER),
    JPEG("jpeg", "image/jpeg", FileTypeEnum.OTHER),
    PNG("png", "image/png", FileTypeEnum.OTHER),
    WEBP("webp", "image/webp", FileTypeEnum.OTHER),
    ;
    //todo add excel, docx

    private final String extension;
    private final String contentType;
    private final FileTypeEnum fileType;

    public static HttpContentTypes getContentTypeByExtension(String extension) {
        return Arrays.stream(values()).filter(v -> StringUtils.equals(v.getExtension(), extension))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No such extension: " + extension));
    }
}
