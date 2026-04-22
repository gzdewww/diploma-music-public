package org.diplom.backend.messages;

import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
class MessagesSocketController {

    private final MessagesService service;
    private final SimpMessagingTemplate template;

    MessagesSocketController(MessagesService service, SimpMessagingTemplate template) {
        this.service = service;
        this.template = template;
    }

    @MessageMapping("/chat.private")
    public void sendPrivateMessage(@Valid WsSendMessageRequest request, Principal principal) {
        String senderId = principal.getName();
        MessageDto message = service.saveMessage(senderId, request.recipientId(), request.content());
        template.convertAndSendToUser(request.recipientId(), "/queue/messages", message);
        template.convertAndSendToUser(senderId, "/queue/messages", message);
    }
}
