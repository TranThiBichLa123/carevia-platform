package com.carevia.controller.chat;

import com.carevia.shared.dto.request.chat.ChatRequest;
import com.carevia.shared.dto.response.chat.ChatResponse;
import com.carevia.shared.dto.response.chat.ConversationResponse;
import com.carevia.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/conversations")
    public List<ConversationResponse> getConversations() {
        return chatService.getConversations();
    }

    @PostMapping("/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationResponse openConversation(@RequestParam Long brandId) {
        return chatService.openConversation(brandId);
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public List<ChatResponse> getMessages(@PathVariable Long conversationId) {
        return chatService.getMessages(conversationId);
    }

    @PostMapping("/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatResponse sendMessage(@Valid @RequestBody ChatRequest request) {
        return chatService.sendMessage(request);
    }
}
