package org.diplom.backend.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

@Service
public class SessionTokenService {

    private final String secret;
    private final long ttlSeconds;
    private final ObjectMapper objectMapper;

    public SessionTokenService(
        @Value("${security.auth.token-secret:change-me-super-secret}") String secret,
        @Value("${security.auth.token-ttl-seconds:86400}") long ttlSeconds,
        ObjectMapper objectMapper
    ) {
        this.secret = secret;
        this.ttlSeconds = ttlSeconds;
        this.objectMapper = objectMapper;
    }

    public String issueToken(SessionPrincipal principal) {
        long exp = Instant.now().plusSeconds(ttlSeconds).getEpochSecond();
        String payloadJson;
        try {
            payloadJson = objectMapper.writeValueAsString(Map.of("sub", principal.getId().toString(), "exp", exp));
        } catch (Exception e) {
            throw new IllegalStateException("Could not serialize auth token", e);
        }
        String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        return payload + "." + sign(payload);
    }

    public UUID verifyAndExtractUserId(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            throw new IllegalArgumentException("Malformed token");
        }
        if (!sign(parts[0]).equals(parts[1])) {
            throw new IllegalArgumentException("Invalid signature");
        }

        try {
            byte[] jsonBytes = Base64.getUrlDecoder().decode(parts[0]);
            Map<?, ?> payload = objectMapper.readValue(jsonBytes, Map.class);
            Number exp = (Number) payload.get("exp");
            if (exp == null || Instant.now().getEpochSecond() > exp.longValue()) {
                throw new IllegalArgumentException("Token has expired");
            }
            return UUID.fromString(String.valueOf(payload.get("sub")));
        } catch (Exception e) {
            throw new IllegalArgumentException("Could not parse token", e);
        }
    }

    public long getTtlSeconds() {
        return ttlSeconds;
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign auth token", e);
        }
    }
}
