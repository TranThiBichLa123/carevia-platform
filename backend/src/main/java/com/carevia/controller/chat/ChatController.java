package com.carevia.controller.chat;

import com.carevia.core.domain.chat.ConversationStatus;
import com.carevia.shared.dto.request.chat.CannedReplyRequest;
import com.carevia.shared.dto.request.chat.ChatRequest;
import com.carevia.shared.dto.request.chat.OrderMessageRequest;
import com.carevia.shared.dto.request.chat.ProductMessageRequest;
import com.carevia.shared.dto.request.chat.UpdateConversationRequest;
import com.carevia.shared.dto.request.chat.VoucherMessageRequest;
import com.carevia.shared.dto.response.chat.CannedReplyResponse;
import com.carevia.shared.dto.response.chat.ChatResponse;
import com.carevia.shared.dto.response.chat.ConversationResponse;
import com.carevia.shared.dto.response.chat.OrderCardResponse;
import com.carevia.shared.dto.response.chat.ProductCardResponse;
import com.carevia.shared.dto.response.chat.VoucherCardResponse;
import com.carevia.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/conversations")
    public List<ConversationResponse> getConversations(
            @RequestParam(required = false) ConversationStatus status) {
        return chatService.getConversations(status);
    }

    @PostMapping("/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationResponse openConversation(@RequestParam Long brandId) {
        return chatService.openConversation(brandId);
    }

    @PatchMapping("/conversations/{conversationId}")
    public ConversationResponse updateConversation(
            @PathVariable Long conversationId,
            @Valid @RequestBody UpdateConversationRequest request) {
        return chatService.updateConversation(conversationId, request);
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public List<ChatResponse> getMessages(@PathVariable Long conversationId) {
        return chatService.getMessages(conversationId);
    }

    /** Đơn hàng của khách trong hội thoại (chỉ đơn có sản phẩm của brand) */
    @GetMapping("/conversations/{conversationId}/orders")
    public List<OrderCardResponse> listConversationOrders(@PathVariable Long conversationId) {
        return chatService.listConversationOrders(conversationId);
    }

    /** Voucher còn hiệu lực mà brand có thể gửi trong hội thoại */
    @GetMapping("/conversations/{conversationId}/vouchers")
    public List<VoucherCardResponse> listSendableVouchers(@PathVariable Long conversationId) {
        return chatService.listSendableVouchers(conversationId);
    }

    /** Tìm/lọc sản phẩm của brand để gửi vào chat */
    @GetMapping("/products/search")
    public List<ProductCardResponse> searchProducts(
            @RequestParam Long brandId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Boolean inStockOnly) {
        return chatService.searchProductsForChat(brandId, keyword, minPrice, maxPrice, categoryId, inStockOnly);
    }

    @PostMapping("/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatResponse sendMessage(@Valid @RequestBody ChatRequest request) {
        return chatService.sendMessage(request);
    }

    @PostMapping("/messages/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatResponse sendProductMessage(@Valid @RequestBody ProductMessageRequest request) {
        return chatService.sendProductMessage(request);
    }

    @PostMapping("/messages/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatResponse sendOrderMessage(@Valid @RequestBody OrderMessageRequest request) {
        return chatService.sendOrderMessage(request);
    }

    @PostMapping("/messages/vouchers")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatResponse sendVoucherMessage(@Valid @RequestBody VoucherMessageRequest request) {
        return chatService.sendVoucherMessage(request);
    }

    @GetMapping("/canned-replies")
    public List<CannedReplyResponse> listCannedReplies() {
        return chatService.listCannedReplies();
    }

    @PostMapping("/canned-replies")
    @ResponseStatus(HttpStatus.CREATED)
    public CannedReplyResponse createCannedReply(@Valid @RequestBody CannedReplyRequest request) {
        return chatService.createCannedReply(request);
    }

    @PutMapping("/canned-replies/{replyId}")
    public CannedReplyResponse updateCannedReply(
            @PathVariable Long replyId,
            @Valid @RequestBody CannedReplyRequest request) {
        return chatService.updateCannedReply(replyId, request);
    }

    @DeleteMapping("/canned-replies/{replyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCannedReply(@PathVariable Long replyId) {
        chatService.deleteCannedReply(replyId);
    }
}
