package org.diplom.backend.licenses;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.diplom.backend.auth.CurrentSessionPrincipal;
import org.diplom.backend.auth.SessionPrincipal;
import org.diplom.backend.auth.SessionPrincipalHelper;
import org.diplom.backend.common.ApiResponse;
import org.diplom.backend.security.AllowedRoles;
import org.diplom.backend.security.AppRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;

@Entity
@Table(name = "licenses")
class LicenseEntity {
    @Id public String id;
    @Column(name = "order_id")
    public String orderId;
    @Column(name = "buyer_id")
    public String buyerId;
    @Column(name = "track_id")
    public String trackId;
    @Column(name = "license_type")
    public String licenseType;
    public BigDecimal price;
    @Column(name = "issued_at")
    public OffsetDateTime issuedAt;
    @Column(name = "buyer_display_name")
    public String buyerDisplayName;
    @Column(name = "producer_display_name")
    public String producerDisplayName;
    @Column(name = "track_title")
    public String trackTitle;
    @Column(name = "rights_text")
    public String rightsText;
    @Column(name = "document_key")
    public String documentKey;
}

interface LicenseRepository extends JpaRepository<LicenseEntity, String> {}
record LicenseResponse(
    String id,
    String orderId,
    String buyerId,
    String trackId,
    String licenseType,
    BigDecimal price,
    String issuedAt,
    String buyerDisplayName,
    String producerDisplayName,
    String trackTitle,
    String rightsText
) {}
record LicenseAccessRequest(String licenseId, String buyerId) {}
record LicenseAccessResponse(String licenseFileUrl, String packageManifestUrl, String expiresAt) {}

@Service
class LicensesService {
    private final LicenseRepository repo;
    private final String secureTokenSecret;
    private final long urlTtlSeconds;

    LicensesService(
        LicenseRepository repo,
        @Value("${security.auth.token-secret:dev-very-secret-token-key-change-me}") String secureTokenSecret,
        @Value("${licenses.download-url-ttl-seconds:900}") long urlTtlSeconds
    ) {
        this.repo = repo;
        this.secureTokenSecret = secureTokenSecret;
        this.urlTtlSeconds = urlTtlSeconds;
    }

    List<LicenseResponse> list(String buyerId) {
        return repo.findAll().stream().filter(l -> l.buyerId.equals(buyerId)).map(this::toDto).toList();
    }

    LicenseResponse issue(LicenseResponse request) {
        LicenseEntity e = new LicenseEntity();
        e.id = UUID.randomUUID().toString();
        e.orderId = request.orderId();
        e.buyerId = request.buyerId();
        e.trackId = request.trackId();
        e.licenseType = request.licenseType();
        e.price = request.price();
        e.issuedAt = OffsetDateTime.now();
        e.buyerDisplayName = request.buyerDisplayName();
        e.producerDisplayName = request.producerDisplayName();
        e.trackTitle = request.trackTitle();
        e.rightsText = request.rightsText();
        repo.save(e);
        return toDto(e);
    }

    LicenseAccessResponse createDownloadLinks(LicenseAccessRequest request, String baseUrl) {
        LicenseEntity license = repo.findById(request.licenseId())
            .filter(l -> l.buyerId.equals(request.buyerId()))
            .orElseThrow(() -> new IllegalArgumentException("License not found or buyer mismatch"));

        ensurePdfExists(license);

        long expiresAt = Instant.now().plusSeconds(urlTtlSeconds).getEpochSecond();
        String token = buildToken(license.id, license.buyerId, expiresAt);
        return new LicenseAccessResponse(
            baseUrl + "/api/licenses/download/" + token,
            baseUrl + "/api/licenses/package/" + token,
            OffsetDateTime.ofInstant(Instant.ofEpochSecond(expiresAt), OffsetDateTime.now().getOffset()).toString()
        );
    }

    ResponseEntity<Resource> downloadPdfByToken(String token) {
        TokenPayload payload = parseToken(token);
        LicenseEntity license = repo.findById(payload.licenseId())
            .filter(l -> l.buyerId.equals(payload.buyerId()))
            .orElseThrow(() -> new IllegalArgumentException("License not found"));
        ensurePdfExists(license);

        Path path = Path.of(license.documentKey);
        try {
            byte[] data = Files.readAllBytes(path);
            return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(path.getFileName().toString()).build().toString())
                .body(new ByteArrayResource(data));
        } catch (Exception e) {
            throw new IllegalStateException("Unable to read license pdf", e);
        }
    }

    ResponseEntity<Resource> downloadPackageManifestByToken(String token) {
        TokenPayload payload = parseToken(token);
        LicenseEntity license = repo.findById(payload.licenseId())
            .filter(l -> l.buyerId.equals(payload.buyerId()))
            .orElseThrow(() -> new IllegalArgumentException("License not found"));

        String content = """
            DIPLOMA MUSIC PURCHASE PACKAGE

            License ID: %s
            Order ID: %s
            Buyer: %s (%s)
            Producer: %s
            Track: %s (%s)
            License type: %s
            Issued at: %s

            Rights:
            %s
            """.formatted(
            license.id,
            license.orderId,
            license.buyerDisplayName,
            license.buyerId,
            license.producerDisplayName,
            license.trackTitle,
            license.trackId,
            license.licenseType,
            license.issuedAt,
            license.rightsText == null ? "-" : license.rightsText
        );

        byte[] data = content.getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
            .contentType(MediaType.TEXT_PLAIN)
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("license-package-" + license.id + ".txt").build().toString())
            .body(new ByteArrayResource(data));
    }

    private LicenseResponse toDto(LicenseEntity l) {
        return new LicenseResponse(
            l.id,
            l.orderId,
            l.buyerId,
            l.trackId,
            l.licenseType,
            l.price,
            l.issuedAt.toString(),
            l.buyerDisplayName,
            l.producerDisplayName,
            l.trackTitle,
            l.rightsText
        );
    }

    private void ensurePdfExists(LicenseEntity license) {
        try {
            Path root = Path.of(System.getProperty("java.io.tmpdir"), "diploma-license-records");
            Files.createDirectories(root);
            Path output = root.resolve("license-" + license.id + ".pdf");
            if (Files.exists(output)) {
                license.documentKey = output.toString();
                repo.save(license);
                return;
            }

            try (PDDocument document = new PDDocument(); ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                PDPage page = new PDPage();
                document.addPage(page);
                try (PDPageContentStream stream = new PDPageContentStream(document, page)) {
                    stream.setFont(PDType1Font.HELVETICA, 12);
                    stream.beginText();
                    stream.newLineAtOffset(50, 750);
                    for (String line : List.of(
                        "DIPLOMA MUSIC LICENSE RECORD",
                        "License ID: " + license.id,
                        "Order ID: " + license.orderId,
                        "Buyer: " + nullSafe(license.buyerDisplayName) + " (" + license.buyerId + ")",
                        "Producer: " + nullSafe(license.producerDisplayName),
                        "Track: " + nullSafe(license.trackTitle) + " (" + license.trackId + ")",
                        "License: " + license.licenseType,
                        "Issued At: " + license.issuedAt,
                        "Rights: " + (license.rightsText == null || license.rightsText.isBlank() ? "N/A" : license.rightsText.replace('\n', ';'))
                    )) {
                        stream.showText(line);
                        stream.newLineAtOffset(0, -18);
                    }
                    stream.endText();
                }
                document.save(bos);
                Files.write(output, bos.toByteArray());
            }

            license.documentKey = output.toString();
            repo.save(license);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to generate license pdf", ex);
        }
    }

    private String buildToken(String licenseId, String buyerId, long expiresAtEpochSec) {
        String payload = licenseId + "." + buyerId + "." + expiresAtEpochSec;
        return Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8))
            + "."
            + hmac(payload);
    }

    private TokenPayload parseToken(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 2) throw new IllegalArgumentException("Invalid token");
        String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        if (!hmac(payload).equals(parts[1])) throw new IllegalArgumentException("Bad signature");

        String[] fields = payload.split("\\.", 3);
        if (fields.length != 3) throw new IllegalArgumentException("Invalid token payload");
        long expiresAt = Long.parseLong(fields[2]);
        if (Instant.now().getEpochSecond() > expiresAt) throw new IllegalArgumentException("Token expired");

        return new TokenPayload(fields[0], fields[1]);
    }

    private String hmac(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secureTokenSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Cannot sign token", e);
        }
    }

    private String nullSafe(String value) { return value == null ? "-" : value; }

    record TokenPayload(String licenseId, String buyerId) {}
}

@RestController
@RequestMapping("/api/licenses")
class LicensesController {
    private final LicensesService service;

    LicensesController(LicensesService service) { this.service = service; }

    @GetMapping
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN, AppRole.MODERATOR})
    ApiResponse<List<LicenseResponse>> list(
        @CurrentSessionPrincipal SessionPrincipal principal,
        @io.swagger.v3.oas.annotations.Parameter(description = "Canonical buyer selector. Use targetBuyerId.")
        @RequestParam(required = false) String targetBuyerId,
        @io.swagger.v3.oas.annotations.Parameter(description = "Deprecated alias for backward compatibility. Will be removed.", deprecated = true)
        @RequestParam(required = false) String targetUserId
    ) {
        return new ApiResponse<>(service.list(SessionPrincipalHelper.resolveSelfOrAdminTarget(principal, SessionPrincipalHelper.resolveCanonicalTargetBuyerId(targetBuyerId, targetUserId))));
    }

    @PostMapping
    @AllowedRoles({AppRole.ADMIN, AppRole.PRODUCER})
    ApiResponse<LicenseResponse> issue(@RequestBody LicenseResponse request) { return new ApiResponse<>(service.issue(request)); }

    @PostMapping("/access-link")
    @Deprecated(forRemoval = false)
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<LicenseAccessResponse> createAccessLink(@RequestBody LicenseAccessRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String baseUrl = httpRequest.getScheme() + "://" + httpRequest.getServerName() + (httpRequest.getServerPort() > 0 ? ":" + httpRequest.getServerPort() : "");
        return new ApiResponse<>(service.createDownloadLinks(request, baseUrl));
    }

    @PostMapping("/access-links")
    @AllowedRoles({AppRole.BUYER, AppRole.PRODUCER, AppRole.ADMIN})
    ApiResponse<LicenseAccessResponse> createAccessLinks(@RequestBody LicenseAccessRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String baseUrl = httpRequest.getScheme() + "://" + httpRequest.getServerName() + (httpRequest.getServerPort() > 0 ? ":" + httpRequest.getServerPort() : "");
        return new ApiResponse<>(service.createDownloadLinks(request, baseUrl));
    }

    @GetMapping("/download/{token}")
    ResponseEntity<Resource> downloadLicensePdf(@PathVariable String token) { return service.downloadPdfByToken(token); }

    @GetMapping("/package/{token}")
    ResponseEntity<Resource> downloadPackage(@PathVariable String token) { return service.downloadPackageManifestByToken(token); }
}
