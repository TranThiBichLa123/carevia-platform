package com.carevia.controller.ai;

import com.carevia.service.AiChatService;
import com.carevia.shared.dto.request.ai.AiChatRequest;
import com.carevia.shared.dto.response.ai.AiChatResponse;
import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
public class AiChatController {

    private final AiChatService aiChatService;

    public AiChatController(AiChatService aiChatService) {
        this.aiChatService = aiChatService;
    }

    @PostMapping("/chat")
    public ResponseEntity<AiChatResponse> chat(
            @Valid @RequestBody AiChatRequest request,
            Authentication authentication) {

        String email = authentication.getName();

       AiChatResponse response =
        aiChatService.chat(
                request.getConversationId(),
                request.getMessage(),
                email
        );

        return ResponseEntity.ok(response);
    }
}