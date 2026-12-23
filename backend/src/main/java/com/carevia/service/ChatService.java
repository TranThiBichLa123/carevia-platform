package com.carevia.service;

import com.carevia.core.domain.Account;
import com.carevia.core.domain.Brand;
import com.carevia.core.domain.Device;
import com.carevia.core.domain.Order;
import com.carevia.core.domain.OrderItem;
import com.carevia.core.domain.Staff;
import com.carevia.core.domain.Voucher;
import com.carevia.core.domain.chat.CannedReplyEntity;
import com.carevia.core.domain.chat.ChatAttachmentEntity;
import com.carevia.core.domain.chat.ChatConversationEntity;
import com.carevia.core.domain.chat.ChatMessage;
import com.carevia.core.domain.chat.ChatMessageEntity;
import com.carevia.core.domain.chat.ChatMessageOrderEntity;
import com.carevia.core.domain.chat.ChatMessageProductEntity;
import com.carevia.core.domain.chat.ChatMessageVoucherEntity;
import com.carevia.core.domain.chat.ConversationStatus;
import com.carevia.core.domain.chat.MessageSender;
import com.carevia.core.domain.chat.MessageStatus;
import com.carevia.core.repository.AccountRepository;
import com.carevia.core.repository.BrandRepository;
import com.carevia.core.repository.CannedReplyRepository;
import com.carevia.core.repository.ChatConversationRepository;
import com.carevia.core.repository.ChatMessageRepository;
import com.carevia.core.repository.DeviceRepository;
import com.carevia.core.repository.OrderRepository;
import com.carevia.core.repository.StaffRepository;
import com.carevia.core.repository.VoucherRepository;
import com.carevia.shared.constant.DeviceStatus;
import com.carevia.shared.constant.NotificationType;
import com.carevia.shared.constant.Role;
import com.carevia.shared.dto.request.chat.AttachmentRequest;
import com.carevia.shared.dto.request.chat.CannedReplyRequest;
import com.carevia.shared.dto.request.chat.ChatRequest;
import com.carevia.shared.dto.request.chat.OrderMessageRequest;
import com.carevia.shared.dto.request.chat.ProductMessageRequest;
import com.carevia.shared.dto.request.chat.UpdateConversationRequest;
import com.carevia.shared.dto.request.chat.VoucherMessageRequest;
import com.carevia.shared.dto.response.chat.AttachmentResponse;
import com.carevia.shared.dto.response.chat.CannedReplyResponse;
import com.carevia.shared.dto.response.chat.ChatResponse;
import com.carevia.shared.dto.response.chat.ConversationResponse;
import com.carevia.shared.dto.response.chat.OrderCardResponse;
import com.carevia.shared.dto.response.chat.ProductCardResponse;
import com.carevia.shared.dto.response.chat.VoucherCardResponse;
import com.carevia.shared.exception.InvalidRequestException;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.SecurityUtils;
import jakarta.persistence.criteria.Predicate;
import jakarta.transaction.Transactional;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

@Service
public class ChatService {

    private final AccountRepository accountRepository;
    private final BrandRepository brandRepository;
    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final StaffBrandAccessService staffBrandAccessService;
    private final DeviceRepository deviceRepository;
    private final OrderRepository orderRepository;
    private final VoucherRepository voucherRepository;
    private final CannedReplyRepository cannedReplyRepository;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    public ChatService(
            AccountRepository accountRepository,
            BrandRepository brandRepository,
            ChatConversationRepository conversationRepository,
            ChatMessageRepository messageRepository,
            StaffBrandAccessService staffBrandAccessService,
            DeviceRepository deviceRepository,
            OrderRepository orderRepository,
            VoucherRepository voucherRepository,
            CannedReplyRepository cannedReplyRepository,
            StaffRepository staffRepository,
            NotificationService notificationService) {
        this.accountRepository = accountRepository;
        this.brandRepository = brandRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.staffBrandAccessService = staffBrandAccessService;
        this.deviceRepository = deviceRepository;
        this.orderRepository = orderRepository;
        this.voucherRepository = voucherRepository;
        this.cannedReplyRepository = cannedReplyRepository;
        this.staffRepository = staffRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public List<ConversationResponse> getConversations(ConversationStatus status) {
        Account account = currentAccount();
        List<ChatConversationEntity> conversations;
        MessageSender currentSender;

        if (account.getRole() == Role.CLIENT) {
            conversations = status == null
                    ? conversationRepository.findByClient_IdOrderByLastMessageAtDesc(account.getId())
                    : conversationRepository.findByClient_IdAndStatusOrderByLastMessageAtDesc(account.getId(), status);
            currentSender = MessageSender.CLIENT;
        } else if (account.getRole() == Role.STAFF) {
            Brand brand = staffBrandAccessService.requireCurrentStaffBrand();
            conversations = status == null
                    ? conversationRepository.findByBrand_IdOrderByLastMessageAtDesc(brand.getId())
                    : conversationRepository.findByBrand_IdAndStatusOrderByLastMessageAtDesc(brand.getId(), status);
            currentSender = MessageSender.BRAND;
        } else {
            throw new UnauthorizedException("Chat is available to clients and brand staff only");
        }

        return conversations.stream()
                .map(conversation -> toConversationResponse(conversation, currentSender))
                .toList();
    }

    /** Nhân viên cập nhật trạng thái / nhãn / phân công hội thoại */
    @Transactional
    public ConversationResponse updateConversation(Long conversationId, UpdateConversationRequest request) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(conversationId, account);
        if (account.getRole() != Role.STAFF) {
            throw new UnauthorizedException("Only brand staff can update conversation state");
        }

        if (request.getStatus() != null) {
            conversation.setStatus(request.getStatus());
        }
        if (request.getTags() != null) {
            List<String> tags = request.getTags().stream()
                    .filter(tag -> tag != null && !tag.isBlank())
                    .map(String::trim)
                    .distinct()
                    .limit(5)
                    .toList();
            conversation.getTags().clear();
            conversation.getTags().addAll(tags);
        }
        if (request.isClearAssignedStaff()) {
            conversation.setAssignedStaff(null);
        } else if (request.getAssignedStaffId() != null) {
            Staff staff = staffRepository.findById(request.getAssignedStaffId())
                    .orElseThrow(() -> new ResourceNotFoundException("Staff not found"));
            if (staff.getBrand() == null
                    || !staff.getBrand().getId().equals(conversation.getBrand().getId())) {
                throw new InvalidRequestException(
                        "Chỉ phân công được nhân viên thuộc cùng thương hiệu");
            }
            conversation.setAssignedStaff(staff);
        }

        conversationRepository.save(conversation);
        return toConversationResponse(conversation, MessageSender.BRAND);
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
            throw new InvalidRequestException("Only chat messages can be sent");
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

        return persistMessage(conversation, message, sender,
                message.getContent().isBlank() ? "Tệp đính kèm" : message.getContent(),
                request.getClientTempId());
    }

    /** Gửi 1-5 thẻ sản phẩm thuộc brand của hội thoại */
    @Transactional
    public ChatResponse sendProductMessage(ProductMessageRequest request) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(request.getConversationId(), account);
        MessageSender sender = senderOf(account);

        List<Long> deviceIds = new ArrayList<>(new LinkedHashSet<>(request.getDeviceIds()));
        List<Device> devices = deviceRepository.findAllById(deviceIds);
        if (devices.size() != deviceIds.size()) {
            throw new ResourceNotFoundException("Một số sản phẩm không tồn tại");
        }
        Long brandId = conversation.getBrand().getId();
        for (Device device : devices) {
            if (device.getBrand() == null || !brandId.equals(device.getBrand().getId())) {
                throw new InvalidRequestException(
                        "Sản phẩm không thuộc thương hiệu của hội thoại này");
            }
            if (device.getDeletedAt() != null || device.getStatus() == DeviceStatus.INACTIVE) {
                throw new InvalidRequestException(
                        "Không thể gửi sản phẩm đã ngừng kinh doanh");
            }
        }

        ChatMessageEntity message = baseMessage(conversation, account, sender,
                request.getContent(), ChatMessage.MessageType.PRODUCT);
        for (Device device : devices) {
            message.getProducts().add(ChatMessageProductEntity.builder()
                    .message(message)
                    .device(device)
                    .build());
        }

        return persistMessage(conversation, message, sender,
                "🛍️ Đã gửi " + devices.size() + " sản phẩm",
                request.getClientTempId());
    }

    /** Gửi thẻ đơn hàng: đơn phải của khách trong hội thoại và chứa sản phẩm của brand */
    @Transactional
    public ChatResponse sendOrderMessage(OrderMessageRequest request) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(request.getConversationId(), account);
        MessageSender sender = senderOf(account);

        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        requireOrderInConversation(conversation, order);

        ChatMessageEntity message = baseMessage(conversation, account, sender,
                request.getContent(), ChatMessage.MessageType.ORDER);
        message.setOrderRef(ChatMessageOrderEntity.builder()
                .message(message)
                .order(order)
                .build());

        return persistMessage(conversation, message, sender,
                "📦 Đơn hàng " + order.getOrderCode(),
                request.getClientTempId());
    }

    /** Shop gửi voucher cho khách (chỉ nhân viên brand) */
    @Transactional
    public ChatResponse sendVoucherMessage(VoucherMessageRequest request) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(request.getConversationId(), account);
        MessageSender sender = senderOf(account);
        if (sender != MessageSender.BRAND) {
            throw new UnauthorizedException("Only brand staff can send vouchers");
        }

        Voucher voucher = voucherRepository.findById(request.getVoucherId())
                .orElseThrow(() -> new ResourceNotFoundException("Voucher not found"));
        requireVoucherForBrand(conversation.getBrand().getId(), voucher);

        ChatMessageEntity message = baseMessage(conversation, account, sender,
                request.getContent(), ChatMessage.MessageType.VOUCHER);
        message.setVoucherRef(ChatMessageVoucherEntity.builder()
                .message(message)
                .voucher(voucher)
                .build());

        return persistMessage(conversation, message, sender,
                "🎟️ Voucher " + voucher.getCode(),
                request.getClientTempId());
    }

    /**
     * Tìm/lọc sản phẩm của một brand để gửi vào chat.
     * Nhân viên chỉ tìm trong brand của mình; khách phải có hội thoại với brand đó.
     */
    @Transactional
    public List<ProductCardResponse> searchProductsForChat(
            Long brandId,
            String keyword,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Long categoryId,
            Boolean inStockOnly) {
        Account account = currentAccount();
        requireBrandCatalogAccess(account, brandId);

        Specification<Device> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));
            predicates.add(cb.equal(root.get("brand").get("id"), brandId));
            predicates.add(cb.notEqual(root.get("status"), DeviceStatus.INACTIVE));
            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), like),
                        cb.like(cb.lower(root.get("sku")), like),
                        cb.like(cb.lower(root.get("description")), like)));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (Boolean.TRUE.equals(inStockOnly)) {
                predicates.add(cb.equal(root.get("status"), DeviceStatus.AVAILABLE));
                predicates.add(cb.greaterThan(root.get("stock"), 0));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return deviceRepository
                .findAll(spec, PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "sold")))
                .map(this::toProductCard)
                .toList();
    }

    /** Đơn hàng của khách trong hội thoại, chỉ gồm đơn có sản phẩm của brand */
    @Transactional
    public List<OrderCardResponse> listConversationOrders(Long conversationId) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(conversationId, account);
        return orderRepository
                .findByAccountIdAndBrandId(conversation.getClient().getId(), conversation.getBrand().getId())
                .stream()
                .map(this::toOrderCard)
                .toList();
    }

    /** Voucher còn hiệu lực mà brand có thể gửi trong hội thoại */
    @Transactional
    public List<VoucherCardResponse> listSendableVouchers(Long conversationId) {
        Account account = currentAccount();
        ChatConversationEntity conversation = requireConversationAccess(conversationId, account);
        return voucherRepository
                .findSendableForBrand(conversation.getBrand().getId(), Instant.now())
                .stream()
                .map(this::toVoucherCard)
                .toList();
    }

    @Transactional
    public List<CannedReplyResponse> listCannedReplies() {
        Brand brand = staffBrandAccessService.requireCurrentStaffBrand();
        return cannedReplyRepository.findByBrand_IdOrderByCreatedAtDesc(brand.getId())
                .stream()
                .map(this::toCannedReplyResponse)
                .toList();
    }

    @Transactional
    public CannedReplyResponse createCannedReply(CannedReplyRequest request) {
        Brand brand = staffBrandAccessService.requireCurrentStaffBrand();
        CannedReplyEntity reply = cannedReplyRepository.save(CannedReplyEntity.builder()
                .brand(brand)
                .title(request.getTitle().trim())
                .content(request.getContent().trim())
                .build());
        return toCannedReplyResponse(reply);
    }

    @Transactional
    public CannedReplyResponse updateCannedReply(Long replyId, CannedReplyRequest request) {
        CannedReplyEntity reply = requireOwnCannedReply(replyId);
        reply.setTitle(request.getTitle().trim());
        reply.setContent(request.getContent().trim());
        return toCannedReplyResponse(cannedReplyRepository.save(reply));
    }

    @Transactional
    public void deleteCannedReply(Long replyId) {
        cannedReplyRepository.delete(requireOwnCannedReply(replyId));
    }

    private CannedReplyEntity requireOwnCannedReply(Long replyId) {
        Brand brand = staffBrandAccessService.requireCurrentStaffBrand();
        CannedReplyEntity reply = cannedReplyRepository.findById(replyId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy câu trả lời mẫu"));
        if (!reply.getBrand().getId().equals(brand.getId())) {
            throw new UnauthorizedException("Bạn chỉ được sửa/xóa câu trả lời mẫu của thương hiệu mình");
        }
        return reply;
    }

    private ChatMessageEntity baseMessage(
            ChatConversationEntity conversation,
            Account account,
            MessageSender sender,
            String content,
            ChatMessage.MessageType type) {
        return ChatMessageEntity.builder()
                .conversationId(conversation.getId())
                .senderId(account.getId())
                .senderType(sender)
                .content(content == null ? "" : content.trim())
                .type(type)
                .status(MessageStatus.SENT)
                .timestamp(Instant.now())
                .attachments(new ArrayList<>())
                .products(new ArrayList<>())
                .build();
    }

    /** Lưu tin, cập nhật lastMessage + trạng thái hội thoại rồi trả response */
    private ChatResponse persistMessage(
            ChatConversationEntity conversation,
            ChatMessageEntity message,
            MessageSender sender,
            String lastMessagePreview,
            String clientTempId) {
        messageRepository.save(message);
        conversation.setLastMessage(lastMessagePreview);
        conversation.setLastMessageAt(message.getTimestamp());
        applySenderStatus(conversation, sender);
        conversationRepository.save(conversation);

        dispatchChatNotificationSafely(conversation, message, sender, lastMessagePreview);

        ChatResponse response = toChatResponse(message);
        response.setClientTempId(clientTempId);
        return response;
    }

    private void dispatchChatNotificationSafely(
            ChatConversationEntity conversation,
            ChatMessageEntity message,
            MessageSender sender,
            String preview) {
        if (notificationService == null) {
            return;
        }
        try {
            String snippet = preview != null && preview.length() > 120
                    ? preview.substring(0, 117) + "..."
                    : (preview != null ? preview : "Tin nhắn mới");
            String msgKey = message.getId() != null ? String.valueOf(message.getId()) : String.valueOf(System.nanoTime());

            if (sender == MessageSender.BRAND && conversation.getClient() != null) {
                String brandName = conversation.getBrand() != null ? conversation.getBrand().getName() : "Thương hiệu";
                notificationService.sendRealtimeNotification(
                        conversation.getClient().getId(),
                        "CHAT_MSG_" + msgKey + "_CLIENT_" + conversation.getClient().getId(),
                        "Tin nhắn mới từ " + brandName,
                        snippet,
                        NotificationType.CHAT_MESSAGE,
                        "CHAT_CONVERSATION",
                        conversation.getId(),
                        "/client/chat?conversationId=" + conversation.getId()
                );
            } else if (sender == MessageSender.CLIENT && conversation.getBrand() != null) {
                String clientName = conversation.getClient() != null ? conversation.getClient().getUsername() : "Khách hàng";
                List<Staff> brandStaffs = staffRepository.findApprovedByBrandIdWithAccount(conversation.getBrand().getId());
                if (brandStaffs != null) {
                    for (Staff staff : brandStaffs) {
                        if (staff.getAccount() != null) {
                            notificationService.sendRealtimeNotification(
                                    staff.getAccount().getId(),
                                    "CHAT_MSG_" + msgKey + "_STAFF_" + staff.getAccount().getId(),
                                    "Tin nhắn mới từ " + clientName,
                                    snippet,
                                    NotificationType.CHAT_MESSAGE,
                                    "CHAT_CONVERSATION",
                                    conversation.getId(),
                                    "/staff/chat?conversationId=" + conversation.getId()
                            );
                        }
                    }
                }
            }
        } catch (Exception ignored) {
            // Notification delivery error must never interrupt chat message persistence (UC08/UC09)
        }
    }

    /** Khách nhắn → chờ phản hồi; shop trả lời → mở lại nếu đang chờ */
    private void applySenderStatus(ChatConversationEntity conversation, MessageSender sender) {
        if (sender == MessageSender.CLIENT) {
            conversation.setStatus(ConversationStatus.PENDING);
        } else if (conversation.getStatus() == ConversationStatus.PENDING) {
            conversation.setStatus(ConversationStatus.OPEN);
        }
    }

    private MessageSender senderOf(Account account) {
        return account.getRole() == Role.CLIENT ? MessageSender.CLIENT : MessageSender.BRAND;
    }

    private void requireBrandCatalogAccess(Account account, Long brandId) {
        Brand brand = brandRepository.findById(brandId)
                .filter(candidate -> !Boolean.FALSE.equals(candidate.getIsActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Brand not found or inactive"));

        if (account.getRole() == Role.STAFF) {
            Brand staffBrand = staffBrandAccessService.requireCurrentStaffBrand();
            if (!staffBrand.getId().equals(brand.getId())) {
                throw new UnauthorizedException("Staff can only search products of their own brand");
            }
            return;
        }
        if (account.getRole() == Role.CLIENT) {
            if (!conversationRepository.existsByClient_IdAndBrand_Id(account.getId(), brand.getId())) {
                throw new UnauthorizedException("Bạn chỉ tìm được sản phẩm của shop đang trò chuyện");
            }
            return;
        }
        throw new UnauthorizedException("Chat is available to clients and brand staff only");
    }

    private void requireOrderInConversation(ChatConversationEntity conversation, Order order) {
        if (!order.getAccount().getId().equals(conversation.getClient().getId())) {
            throw new InvalidRequestException(
                    "Đơn hàng không thuộc khách hàng của hội thoại này");
        }
        Long brandId = conversation.getBrand().getId();
        boolean belongsToBrand = order.getItems().stream()
                .map(OrderItem::getDevice)
                .filter(device -> device != null && device.getBrand() != null)
                .anyMatch(device -> brandId.equals(device.getBrand().getId()));
        if (!belongsToBrand) {
            throw new InvalidRequestException(
                    "Đơn hàng không chứa sản phẩm của thương hiệu này");
        }
    }

    private void requireVoucherForBrand(Long brandId, Voucher voucher) {
        if (voucher.getDeletedAt() != null || !voucher.isValid()) {
            throw new InvalidRequestException(
                    "Voucher đã hết hạn hoặc hết lượt sử dụng");
        }
        boolean global = voucher.getApplicableDevice() == null;
        boolean ownBrand = !global
                && voucher.getApplicableDevice().getBrand() != null
                && brandId.equals(voucher.getApplicableDevice().getBrand().getId());
        if (!global && !ownBrand) {
            throw new InvalidRequestException(
                    "Voucher không áp dụng cho thương hiệu này");
        }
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

        Staff assignedStaff = conversation.getAssignedStaff();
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
                .status(conversation.getStatus())
                .tags(new ArrayList<>(conversation.getTags()))
                .assignedStaffId(assignedStaff != null ? assignedStaff.getId() : null)
                .assignedStaffName(assignedStaff != null ? assignedStaff.getFullName() : null)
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

        List<ProductCardResponse> products = message.getProducts().stream()
                .map(link -> toProductCard(link.getDevice()))
                .toList();
        OrderCardResponse order = message.getOrderRef() != null
                ? toOrderCard(message.getOrderRef().getOrder())
                : null;
        VoucherCardResponse voucher = message.getVoucherRef() != null
                ? toVoucherCard(message.getVoucherRef().getVoucher())
                : null;

        return ChatResponse.builder()
                .id(message.getId())
                .conversationId(message.getConversationId())
                .sender(message.getSenderType())
                .senderId(message.getSenderId())
                .content(message.getContent())
                .type(message.getType())
                .status(message.getStatus())
                .attachments(attachments)
                .products(products.isEmpty() ? null : products)
                .order(order)
                .voucher(voucher)
                .createdAt(message.getTimestamp())
                .build();
    }

    private ProductCardResponse toProductCard(Device device) {
        return ProductCardResponse.builder()
                .deviceId(device.getId())
                .name(device.getName())
                .slug(device.getSlug())
                .image(device.getImage())
                .price(device.getPrice())
                .originalPrice(device.getOriginalPrice())
                .discountPercentage(device.getDiscountPercentage())
                .stock(device.getStock())
                .status(device.getStatus())
                .available(device.getDeletedAt() == null && device.isAvailable())
                .build();
    }

    private OrderCardResponse toOrderCard(Order order) {
        List<OrderItem> items = order.getItems();
        String firstItemName = items.stream()
                .map(OrderItem::getDevice)
                .filter(device -> device != null)
                .map(Device::getName)
                .findFirst()
                .orElse(null);
        int totalItems = items.stream()
                .mapToInt(item -> item.getQuantity() != null ? item.getQuantity() : 0)
                .sum();

        return OrderCardResponse.builder()
                .orderId(order.getId())
                .orderCode(order.getOrderCode())
                .status(order.getStatus())
                .paymentStatus(order.getPaymentStatus())
                .totalAmount(order.getTotalAmount())
                .totalItems(totalItems)
                .firstItemName(firstItemName)
                .createdAt(order.getCreatedAt())
                .build();
    }

    private VoucherCardResponse toVoucherCard(Voucher voucher) {
        return VoucherCardResponse.builder()
                .voucherId(voucher.getId())
                .code(voucher.getCode())
                .description(voucher.getDescription())
                .voucherType(voucher.getVoucherType())
                .discountValue(voucher.getDiscountValue())
                .minOrderValue(voucher.getMinOrderValue())
                .maxDiscount(voucher.getMaxDiscount())
                .endDate(voucher.getEndDate())
                .applicableDeviceName(voucher.getApplicableDevice() != null
                        ? voucher.getApplicableDevice().getName()
                        : null)
                .valid(voucher.getDeletedAt() == null && voucher.isValid())
                .build();
    }

    private CannedReplyResponse toCannedReplyResponse(CannedReplyEntity reply) {
        return CannedReplyResponse.builder()
                .id(reply.getId())
                .title(reply.getTitle())
                .content(reply.getContent())
                .createdAt(reply.getCreatedAt())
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





