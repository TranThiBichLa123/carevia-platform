package com.carevia.service;

import com.carevia.core.domain.Account;
import com.carevia.core.domain.Brand;
import com.carevia.core.domain.chat.ChatAttachmentEntity;
import com.carevia.core.domain.chat.ChatConversationEntity;
import com.carevia.core.domain.chat.ChatMessage;
import com.carevia.core.domain.chat.ChatMessageEntity;
import com.carevia.core.domain.chat.MessageSender;
import com.carevia.core.domain.chat.MessageStatus;
import com.carevia.core.repository.AccountRepository;
import com.carevia.core.repository.BrandRepository;
import com.carevia.core.repository.ChatConversationRepository;
import com.carevia.core.repository.ChatMessageRepository;
import com.carevia.shared.constant.Role;
import com.carevia.shared.dto.request.chat.AttachmentRequest;
import com.carevia.shared.dto.request.chat.ChatRequest;
import com.carevia.shared.dto.response.chat.AttachmentResponse;
import com.carevia.shared.dto.response.chat.ChatResponse;
import com.carevia.shared.dto.response.chat.ConversationResponse;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.SecurityUtils;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
public class ChatService {

    private final AccountRepository accountRepository;
    private final BrandRepository brandRepository;
    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final StaffBrandAccessService staffBrandAccessService;

    public ChatService(
            AccountRepository accountRepository,
            BrandRepository brandRepository,
            ChatConversationRepository conversationRepository,
            ChatMessageRepository messageRepository,
            StaffBrandAccessService staffBrandAccessService) {
        this.accountRepository = accountRepository;
        this.brandRepository = brandRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.staffBrandAccessService = staffBrandAccessService;
    }

    @Transactional
    public List<ConversationResponse> getConversations() {
        Account account = currentAccount();
        List<ChatConversationEntity> conversations;
        MessageSender currentSender;

        if (account.getRole() == Role.CLIENT) {
            conversations = conversationRepository.findByClient_IdOrderByLastMessageAtDesc(account.getId());
            currentSender = MessageSender.CLIENT;
        } else if (account.getRole() == Role.STAFF) {
            Brand brand = staffBrandAccessService.requireCurrentStaffBrand();
            conversations = conversationRepository.findByBrand_IdOrderByLastMessageAtDesc(brand.getId());
            currentSender = MessageSender.BRAND;
        } else {
            throw new UnauthorizedException("Chat is available to clients and brand staff only");
        }

        return conversations.stream()
                .map(conversation -> toConversationResponse(conversation, currentSender))
                .toList();
    }

    @Transactional
    public ConversationResponse openConversation(Long brandId) {
        Account client = currentAccount();
        if (client.getRole() != Role.CLIENT) {
            throw new UnauthorizedException("Only clients can start a conversation");
        }

        Brand brand = brandRepository.findById(brandId)
                .filter(candidate -> !Boolean.FALSE.equals(candidate.getIsActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Brand not found or inactive"));

        ChatConversationEntity conversation = conversationRepository
                .findByClient_IdAndBrand_Id(client.getId(), brand.getId())
                .orElseGet(() -> conversationRepository.save(ChatConversationEntity.builder()
                        .client(client)
                        .brand(brand)
                        .build()));

        return toConversationResponse(conversation, MessageSender.CLIENT);
    }

    @Transactional
    public List<ChatResponse> getMessages(Long conversationId) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(conversationId, account);
        MessageSender incomingSender = account.getRole() == Role.CLIENT
                ? MessageSender.BRAND
                : MessageSender.CLIENT;

        List<ChatMessageEntity> messages = messageRepository
                .findTop100ByConversationIdOrderByTimestampDescIdDesc(conversation.getId());
        List<ChatMessageEntity> unreadMessages = messages.stream()
                .filter(message -> message.getSenderType() == incomingSender
                        && message.getStatus() != MessageStatus.READ)
                .toList();
        unreadMessages.forEach(message -> message.setStatus(MessageStatus.READ));
        if (!unreadMessages.isEmpty()) {
            messageRepository.saveAll(unreadMessages);
        }

        return messages.stream()
                .sorted((first, second) -> {
                    int timestampOrder = first.getTimestamp().compareTo(second.getTimestamp());
                    return timestampOrder != 0
                            ? timestampOrder
                            : first.getId().compareTo(second.getId());
                })
                .map(this::toChatResponse)
                .toList();
    }

    @Transactional
    public ChatResponse sendMessage(ChatRequest request) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(request.getConversationId(), account);
        if (request.getType() != null && request.getType() != ChatMessage.MessageType.CHAT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only chat messages can be sent");
        }

        MessageSender sender = account.getRole() == Role.CLIENT
                ? MessageSender.CLIENT
                : MessageSender.BRAND;
        Instant now = Instant.now();
        ChatMessageEntity message = ChatMessageEntity.builder()
                .conversationId(conversation.getId())
                .senderId(account.getId())
                .senderType(sender)
                .content(request.getContent() == null ? "" : request.getContent().trim())
                .type(ChatMessage.MessageType.CHAT)
                .status(MessageStatus.SENT)
                .timestamp(now)
                .attachments(new ArrayList<>())
                .build();

        if (request.getAttachments() != null) {
            for (AttachmentRequest attachment : request.getAttachments()) {
                message.getAttachments().add(ChatAttachmentEntity.builder()
                        .message(message)
                        .type(attachment.getType())
                        .url(attachment.getUrl().trim())
                        .fileName(attachment.getFileName())
                        .mimeType(attachment.getMimeType())
                        .fileSize(attachment.getFileSize())
                        .build());
            }
        }

        messageRepository.save(message);
        conversation.setLastMessage(message.getContent().isBlank()
                ? "Tệp đính kèm"
                : message.getContent());
        conversation.setLastMessageAt(now);
        conversationRepository.save(conversation);

        ChatResponse response = toChatResponse(message);
        response.setClientTempId(request.getClientTempId());
        return response;
    }

    private ChatConversationEntity requireConversationAccess(Long conversationId, Account account) {
        ChatConversationEntity conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found"));

        if (account.getRole() == Role.CLIENT && conversation.getClient().getId().equals(account.getId())) {
            return conversation;
        }

        if (account.getRole() == Role.STAFF) {
            Brand staffBrand = staffBrandAccessService.requireCurrentStaffBrand();
            if (conversation.getBrand().getId().equals(staffBrand.getId())) {
                return conversation;
            }
        }

        throw new UnauthorizedException("You are not a participant in this conversation");
    }

    private ConversationResponse toConversationResponse(
            ChatConversationEntity conversation,
            MessageSender currentSender) {
        long unreadCount = messageRepository.countByConversationIdAndSenderTypeAndStatusIn(
                conversation.getId(),
                currentSender == MessageSender.CLIENT ? MessageSender.BRAND : MessageSender.CLIENT,
                List.of(MessageStatus.SENT, MessageStatus.DELIVERED));

        return ConversationResponse.builder()
                .id(conversation.getId())
                .clientId(conversation.getClient().getId())
                .clientName(conversation.getClient().getUsername())
                .clientAvatar(conversation.getClient().getAvatarUrl())
                .brandId(conversation.getBrand().getId())
                .brandName(conversation.getBrand().getName())
                .brandAvatar(conversation.getBrand().getImage())
                .lastMessage(conversation.getLastMessage())
                .lastMessageAt(conversation.getLastMessageAt())
                .unreadCount(unreadCount)
                .build();
    }

    private ChatResponse toChatResponse(ChatMessageEntity message) {
        List<AttachmentResponse> attachments = message.getAttachments().stream()
                .map(attachment -> AttachmentResponse.builder()
                        .id(attachment.getId())
                        .type(attachment.getType())
                        .url(attachment.getUrl())
                        .fileName(attachment.getFileName())
                        .mimeType(attachment.getMimeType())
                        .fileSize(attachment.getFileSize())
                        .build())
                .toList();

        return ChatResponse.builder()
                .id(message.getId())
                .conversationId(message.getConversationId())
                .sender(message.getSenderType())
                .senderId(message.getSenderId())
                .content(message.getContent())
                .type(message.getType())
                .status(message.getStatus())
                .attachments(attachments)
                .createdAt(message.getTimestamp())
                .build();
    }

    private Account currentAccount() {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("User not authenticated"));
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Current account not found"));
        account.requireActive();
        return account;
    }
}





