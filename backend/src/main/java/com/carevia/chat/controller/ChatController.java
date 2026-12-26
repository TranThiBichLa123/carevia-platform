package com.carevia.chat.controller;

import com.carevia.chat.entity.ConversationStatus;
import com.carevia.chat.dto.CannedReplyRequest;
import com.carevia.chat.dto.ChatRequest;
import com.carevia.chat.dto.OrderMessageRequest;
import com.carevia.chat.dto.ProductMessageRequest;
import com.carevia.chat.dto.UpdateConversationRequest;
import com.carevia.chat.dto.VoucherMessageRequest;
import com.carevia.chat.dto.CannedReplyResponse;
import com.carevia.chat.dto.ChatResponse;
import com.carevia.chat.dto.ConversationResponse;
import com.carevia.chat.dto.OrderCardResponse;
import com.carevia.chat.dto.ProductCardResponse;
import com.carevia.chat.dto.VoucherCardResponse;
import com.carevia.chat.service.ChatService;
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
