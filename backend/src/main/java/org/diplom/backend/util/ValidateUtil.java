package org.diplom.backend.util;

import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.exception.RequiredParameterNotFoundException;
import org.diplom.backend.vo.FileWrapperVo;

public class ValidateUtil {

    private static final Map<String, Long> UPLOAD_SIZE_LIMITS_BYTES = Map.of(
        "jpg", 10L * 1024 * 1024,
        "jpeg", 10L * 1024 * 1024,
        "png", 10L * 1024 * 1024,
        "webp", 10L * 1024 * 1024,
        "mp3", 30L * 1024 * 1024,
        "wav", 80L * 1024 * 1024,
        "zip", 200L * 1024 * 1024
    );

    public ValidateUtil() {
        throw new IllegalStateException("Utility class");
    }

    public static void validateRoleName(String roleName) {
        if (StringUtils.isBlank(roleName)) {
            throw new RequiredParameterNotFoundException("Role name cannot be empty");
        }
        Pattern pattern = Pattern.compile("^ROLE_[A-Z]");
        Matcher matcher = pattern.matcher(roleName);
        if (!matcher.find()) {
            throw new IncorrectFormatException("Invalid role name");
        }
    }


    public static void validateUploadFile(FileWrapperVo file) {
        if (file == null) {
            throw new RequiredParameterNotFoundException("File is required");
        }

        String extension = StringUtils.lowerCase(StringUtils.trimToEmpty(file.getExtension()), Locale.ROOT);
        if (!UPLOAD_SIZE_LIMITS_BYTES.containsKey(extension)) {
            throw new IncorrectFormatException("Unsupported file extension. Allowed: mp3, wav, zip, jpg, jpeg, png, webp");
        }

        String contentType = StringUtils.trimToEmpty(file.getContentType());
        boolean isContentTypeValid = switch (extension) {
            case "jpg", "jpeg" -> StringUtils.equalsAnyIgnoreCase(contentType, "image/jpeg", "image/jpg");
            case "png" -> StringUtils.equalsAnyIgnoreCase(contentType, "image/png");
            case "webp" -> StringUtils.equalsAnyIgnoreCase(contentType, "image/webp");
            case "mp3" -> StringUtils.equalsAnyIgnoreCase(contentType, "audio/mpeg", "audio/mp3");
            case "wav" -> StringUtils.equalsAnyIgnoreCase(contentType, "audio/x-wav", "audio/wav", "audio/wave");
            case "zip" -> StringUtils.equalsAnyIgnoreCase(contentType, "application/zip", "application/x-zip-compressed");
            default -> false;
        };
        if (!isContentTypeValid) {
            throw new IncorrectFormatException("Invalid content type for ." + extension + " file");
        }

        long maxSize = UPLOAD_SIZE_LIMITS_BYTES.get(extension);
        if (file.getSize() > maxSize) {
            throw new IncorrectFormatException("File is too large for ." + extension + ". Max size: " + maxSize + " bytes");
        }
    }

    public static void validateUserDisplayName(String displayName) {
        if (StringUtils.isBlank(displayName)) {
            throw new RequiredParameterNotFoundException("Display name cannot be empty");
        }
    }
}
