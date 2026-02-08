package org.diplom.backend.util;

import org.apache.commons.lang3.StringUtils;
import org.diplom.backend.exception.IncorrectFormatException;
import org.diplom.backend.exception.RequiredParameterNotFoundException;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ValidateUtil {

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

    public static void validateUserDisplayName(String displayName) {
        if (StringUtils.isBlank(displayName)) {
            throw new RequiredParameterNotFoundException("Display name cannot be empty");
        }
    }
}
