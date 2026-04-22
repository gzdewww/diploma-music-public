package org.diplom.backend.notifications;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.diplom.backend.auth.SessionPrincipal;
import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@org.springframework.stereotype.Component
class NotificationsSocketGateway extends TextWebSocketHandler {

    private final ObjectMapper objectMapper;
    private final Map<String, List<WebSocketSession>> sessionsByUserId = new ConcurrentHashMap<>();
    private final Map<String, String> userIdBySessionId = new ConcurrentHashMap<>();

    NotificationsSocketGateway(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(@NonNull WebSocketSession session) throws Exception {
        String userId = resolveUserId(session.getPrincipal());
        if (userId == null || userId.isBlank()) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        userIdBySessionId.put(session.getId(), userId);
        sessionsByUserId.computeIfAbsent(userId, ignored -> new CopyOnWriteArrayList<>()).add(session);
    }

    @Override
    public void afterConnectionClosed(@NonNull WebSocketSession session, @NonNull CloseStatus status) {
        String userId = userIdBySessionId.remove(session.getId());
        if (userId == null) {
            return;
        }

        List<WebSocketSession> sessions = sessionsByUserId.get(userId);
        if (sessions == null) {
            return;
        }

        sessions.removeIf(existing -> Objects.equals(existing.getId(), session.getId()));
        if (sessions.isEmpty()) {
            sessionsByUserId.remove(userId);
        }
    }

    void push(NotificationDto notification) {
        List<WebSocketSession> sessions = sessionsByUserId.get(notification.userId());
        if (sessions == null || sessions.isEmpty()) {
            return;
        }

        try {
            String payload = objectMapper.writeValueAsString(notification);
            for (WebSocketSession session : sessions) {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(payload));
                }
            }
        } catch (JsonProcessingException ignored) {
        } catch (IOException ignored) {
        }
    }

    private String resolveUserId(Principal principal) {
        if (principal instanceof Authentication authentication) {
            Object authPrincipal = authentication.getPrincipal();
            if (authPrincipal instanceof SessionPrincipal sessionPrincipal) {
                return sessionPrincipal.getId().toString();
            }
        }

        return null;
    }
}

@Configuration
@EnableWebSocket
class NotificationsRawWebSocketConfig implements WebSocketConfigurer {

    private final NotificationsSocketGateway notificationsSocketGateway;

    NotificationsRawWebSocketConfig(NotificationsSocketGateway notificationsSocketGateway) {
        this.notificationsSocketGateway = notificationsSocketGateway;
    }

    @Override
    public void registerWebSocketHandlers(@NonNull WebSocketHandlerRegistry registry) {
        registry.addHandler(notificationsSocketGateway, "/ws/notifications")
            .setAllowedOriginPatterns("*");
    }
}
