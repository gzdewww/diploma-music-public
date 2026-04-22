package org.diplom.backend.chat;

import java.security.Principal;
import java.util.Map;
import org.diplom.backend.auth.SessionPrincipal;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.lang.NonNull;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.security.core.Authentication;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.server.support.DefaultHandshakeHandler;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
            .setHandshakeHandler(new UserIdHandshakeHandler())
            .setAllowedOriginPatterns("*");
    }

    private static class UserIdHandshakeHandler extends DefaultHandshakeHandler {
        @Override
        protected Principal determineUser(@NonNull ServerHttpRequest request, @NonNull WebSocketHandler wsHandler,
                                          @NonNull Map<String, Object> attributes) {
            Principal requestPrincipal = request.getPrincipal();
            if (!(requestPrincipal instanceof Authentication authentication)) {
                throw new IllegalStateException("WebSocket authentication is required");
            }

            Object authPrincipal = authentication.getPrincipal();
            if (authPrincipal instanceof SessionPrincipal sessionPrincipal) {
                return () -> sessionPrincipal.getId().toString();
            }

            if (authPrincipal instanceof Principal principal) {
                return principal;
            }

            return authentication;
        }
    }
}
