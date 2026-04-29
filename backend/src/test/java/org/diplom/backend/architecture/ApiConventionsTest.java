package org.diplom.backend.architecture;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class ApiConventionsTest {

    @Test
    void controllersShouldUseApiPrefixOutsideLegacyPackage() throws IOException {
        List<String> violations = new ArrayList<>();
        try (Stream<Path> files = Files.walk(Path.of("src/main/java/org/diplom/backend"))) {
            files.filter(path -> path.toString().endsWith("Controller.java") || path.toString().endsWith("Module.java"))
                .forEach(path -> {
                    try {
                        String content = Files.readString(path);
                        if (path.toString().contains("/controller/")) {
                            return;
                        }
                        if (content.contains("@RequestMapping(\"/") && !content.contains("@RequestMapping(\"/api")) {
                            violations.add(path + " must use /api prefix");
                        }
                    } catch (IOException e) {
                        violations.add(path + " cannot be read");
                    }
                });
        }

        assertTrue(violations.isEmpty(), String.join("\n", violations));
    }

    @Test
    void mutatingEndpointsShouldDeclareAllowedRoles() throws IOException {
        List<String> violations = new ArrayList<>();
        try (Stream<Path> files = Files.walk(Path.of("src/main/java/org/diplom/backend"))) {
            files.filter(path -> path.toString().endsWith("Controller.java") || path.toString().endsWith("Module.java"))
                .forEach(path -> {
                    try {
                        String content = Files.readString(path);
                        boolean hasClassLevelRoles = content.contains("@AllowedRoles") && content.indexOf("class") > content.indexOf("@AllowedRoles");
                        if (path.toString().contains("/controller/") || path.toString().contains("/auth/AuthController.java")) {
                            return;
                        }
                        if (!hasClassLevelRoles && (content.contains("@PostMapping") || content.contains("@PutMapping") || content.contains("@DeleteMapping")) && !content.contains("@AllowedRoles")) {
                            violations.add(path + " has mutating endpoints without @AllowedRoles");
                        }
                    } catch (IOException e) {
                        violations.add(path + " cannot be read");
                    }
                });
        }

        assertTrue(violations.isEmpty(), String.join("\n", violations));
    }
}
