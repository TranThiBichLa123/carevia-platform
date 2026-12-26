package com.carevia.chat.service;

import com.carevia.user.entity.Account;
import com.carevia.device.entity.Brand;
import com.carevia.device.entity.Device;
import com.carevia.voucher.entity.Voucher;
import com.carevia.chat.entity.CannedReplyEntity;
import com.carevia.chat.entity.ChatConversationEntity;
import com.carevia.chat.entity.ChatMessageEntity;
import com.carevia.chat.entity.ConversationStatus;
import com.carevia.chat.entity.MessageSender;
import com.carevia.chat.entity.MessageStatus;
import com.carevia.user.repository.AccountRepository;
import com.carevia.device.repository.BrandRepository;
import com.carevia.chat.repository.CannedReplyRepository;
import com.carevia.chat.repository.ChatConversationRepository;
import com.carevia.chat.repository.ChatMessageRepository;
import com.carevia.device.repository.DeviceRepository;
import com.carevia.order.repository.OrderRepository;
import com.carevia.user.repository.StaffRepository;
import com.carevia.voucher.repository.VoucherRepository;
import com.carevia.shared.constant.AccountStatus;
import com.carevia.shared.constant.DeviceStatus;
import com.carevia.shared.constant.Role;
import com.carevia.shared.constant.VoucherStatus;
import com.carevia.chat.dto.CannedReplyRequest;
import com.carevia.chat.dto.ChatRequest;
import com.carevia.chat.dto.ProductMessageRequest;
import com.carevia.chat.dto.UpdateConversationRequest;
import com.carevia.chat.dto.VoucherMessageRequest;
import com.carevia.chat.dto.CannedReplyResponse;
import com.carevia.shared.exception.InvalidRequestException;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.CustomUserDetails;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import com.carevia.notification.service.NotificationService;
import com.carevia.user.service.StaffBrandAccessService;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock
    private AccountRepository accountRepository;
    @Mock
    private BrandRepository brandRepository;
    @Mock
    private ChatConversationRepository conversationRepository;
    @Mock
    private ChatMessageRepository messageRepository;
    @Mock
    private StaffBrandAccessService staffBrandAccessService;
    @Mock
    private DeviceRepository deviceRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private VoucherRepository voucherRepository;
    @Mock
    private CannedReplyRepository cannedReplyRepository;
    @Mock
    private StaffRepository staffRepository;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ChatService chatService;

    @BeforeEach
    void setUp() {
        authenticateAs(10L);
    }

    private void authenticateAs(Long accountId) {
        CustomUserDetails principal = new CustomUserDetails(
                accountId,
                "client",
                "",
                List.of(new SimpleGrantedAuthority(Role.CLIENT.name())));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal, "token", principal.getAuthorities()));
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void sendMessageUsesAuthenticatedAccountAndPersistsIt() {
        Account client = account(10L);
        ChatConversationEntity conversation = conversation(50L, client);
        when(accountRepository.findById(10L)).thenReturn(Optional.of(client));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));
        when(messageRepository.save(any(ChatMessageEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(conversationRepository.save(any(ChatConversationEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        chatService.sendMessage(ChatRequest.builder()
                .conversationId(50L)
                .content("  Xin chào  ")
                .build());

        ArgumentCaptor<ChatMessageEntity> messageCaptor =
                ArgumentCaptor.forClass(ChatMessageEntity.class);
        verify(messageRepository).save(messageCaptor.capture());
        ChatMessageEntity saved = messageCaptor.getValue();
        assertEquals(10L, saved.getSenderId());
        assertEquals(MessageSender.CLIENT, saved.getSenderType());
        assertEquals(MessageStatus.SENT, saved.getStatus());
        assertEquals("Xin chào", saved.getContent());
        assertEquals("Xin chào", conversation.getLastMessage());
    }

    @Test
    void sendMessageRejectsAccountsOutsideConversation() {
        authenticateAs(20L);
        Account otherClient = account(20L);
        ChatConversationEntity conversation = conversation(50L, account(10L));
        when(accountRepository.findById(20L)).thenReturn(Optional.of(otherClient));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));

        assertThrows(UnauthorizedException.class, () -> chatService.sendMessage(
                ChatRequest.builder()
                        .conversationId(50L)
                        .content("Không được gửi")
                        .build()));

        verify(messageRepository, never()).save(any(ChatMessageEntity.class));
    }

    @Test
    void getMessagesMarksOnlyIncomingMessagesReadAndReturnsChronologicalOrder() {
        Account client = account(10L);
        ChatConversationEntity conversation = conversation(50L, client);
        ChatMessageEntity outgoing = ChatMessageEntity.builder()
                .id(2L)
                .conversationId(50L)
                .senderId(10L)
                .senderType(MessageSender.CLIENT)
                .status(MessageStatus.SENT)
                .timestamp(Instant.parse("2026-10-22T10:02:00Z"))
                .build();
        ChatMessageEntity incoming = ChatMessageEntity.builder()
                .id(1L)
                .conversationId(50L)
                .senderId(12L)
                .senderType(MessageSender.BRAND)
                .status(MessageStatus.SENT)
                .timestamp(Instant.parse("2026-10-22T10:01:00Z"))
                .build();
        when(accountRepository.findById(10L)).thenReturn(Optional.of(client));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));
        when(messageRepository.findTop100ByConversationIdOrderByTimestampDescIdDesc(50L))
                .thenReturn(List.of(outgoing, incoming));

        var result = chatService.getMessages(50L);

        assertEquals(List.of(1L, 2L), result.stream().map(message -> message.getId()).toList());
        assertEquals(MessageStatus.READ, incoming.getStatus());
        assertEquals(MessageStatus.SENT, outgoing.getStatus());
        verify(messageRepository).saveAll(any());
    }

    @Test
    void sendProductMessagePersistsProductLinksAndMarksPending() {
        Account client = account(10L);
        ChatConversationEntity conversation = conversation(50L, client);
        Device device = Device.builder()
                .id(7L)
                .name("Máy rửa mặt")
                .brand(conversation.getBrand())
                .status(DeviceStatus.AVAILABLE)
                .stock(10)
                .build();
        when(accountRepository.findById(10L)).thenReturn(Optional.of(client));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));
        when(deviceRepository.findAllById(List.of(7L))).thenReturn(List.of(device));
        when(messageRepository.save(any(ChatMessageEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(conversationRepository.save(any(ChatConversationEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = chatService.sendProductMessage(ProductMessageRequest.builder()
                .conversationId(50L)
                .deviceIds(List.of(7L))
                .build());

        ArgumentCaptor<ChatMessageEntity> messageCaptor =
                ArgumentCaptor.forClass(ChatMessageEntity.class);
        verify(messageRepository).save(messageCaptor.capture());
        ChatMessageEntity saved = messageCaptor.getValue();
        assertEquals(com.carevia.chat.entity.ChatMessage.MessageType.PRODUCT, saved.getType());
        assertEquals(1, saved.getProducts().size());
        assertEquals(7L, saved.getProducts().get(0).getDevice().getId());
        assertEquals(ConversationStatus.PENDING, conversation.getStatus());
        assertEquals(1, response.getProducts().size());
        assertEquals("Máy rửa mặt", response.getProducts().get(0).getName());
    }

    @Test
    void sendProductMessageRejectsDevicesOfOtherBrands() {
        Account client = account(10L);
        ChatConversationEntity conversation = conversation(50L, client);
        Device foreignDevice = Device.builder()
                .id(9L)
                .name("Sản phẩm shop khác")
                .brand(Brand.builder().id(99L).name("Other").build())
                .status(DeviceStatus.AVAILABLE)
                .stock(5)
                .build();
        when(accountRepository.findById(10L)).thenReturn(Optional.of(client));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));
        when(deviceRepository.findAllById(List.of(9L))).thenReturn(List.of(foreignDevice));

        assertThrows(InvalidRequestException.class,
                () -> chatService.sendProductMessage(ProductMessageRequest.builder()
                        .conversationId(50L)
                        .deviceIds(List.of(9L))
                        .build()));

        verify(messageRepository, never()).save(any(ChatMessageEntity.class));
    }

    @Test
    void sendVoucherMessageRejectsClientSender() {
        Account client = account(10L);
        ChatConversationEntity conversation = conversation(50L, client);
        when(accountRepository.findById(10L)).thenReturn(Optional.of(client));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));

        assertThrows(UnauthorizedException.class, () -> chatService.sendVoucherMessage(
                VoucherMessageRequest.builder()
                        .conversationId(50L)
                        .voucherId(3L)
                        .build()));

        verify(messageRepository, never()).save(any(ChatMessageEntity.class));
    }

    @Test
    void updateConversationRejectsClientRole() {
        Account client = account(10L);
        ChatConversationEntity conversation = conversation(50L, client);
        when(accountRepository.findById(10L)).thenReturn(Optional.of(client));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));

        assertThrows(UnauthorizedException.class, () -> chatService.updateConversation(50L,
                UpdateConversationRequest.builder()
                        .status(ConversationStatus.RESOLVED)
                        .build()));

        verify(conversationRepository, never()).save(any(ChatConversationEntity.class));
    }

    @Test
    void createCannedReplyTrimsAndScopesToStaffBrand() {
        Brand brand = Brand.builder().id(5L).name("Brand").isActive(true).build();
        when(staffBrandAccessService.requireCurrentStaffBrand()).thenReturn(brand);
        when(cannedReplyRepository.save(any(CannedReplyEntity.class)))
                .thenAnswer(invocation -> {
                    CannedReplyEntity entity = invocation.getArgument(0);
                    entity.setId(1L);
                    return entity;
                });

        CannedReplyResponse response = chatService.createCannedReply(CannedReplyRequest.builder()
                .title("  Chào hỏi ")
                .content("  Xin chào {ten_khach}!  ")
                .build());

        ArgumentCaptor<CannedReplyEntity> captor = ArgumentCaptor.forClass(CannedReplyEntity.class);
        verify(cannedReplyRepository).save(captor.capture());
        assertEquals(5L, captor.getValue().getBrand().getId());
        assertEquals("Chào hỏi", response.getTitle());
        assertEquals("Xin chào {ten_khach}!", response.getContent());
    }

    @Test
    void updateCannedReplyChangesOwnBrandReply() {
        Brand brand = Brand.builder().id(5L).name("Brand").isActive(true).build();
        CannedReplyEntity reply = CannedReplyEntity.builder()
                .id(3L).brand(brand).title("Cũ").content("Nội dung cũ").build();
        when(staffBrandAccessService.requireCurrentStaffBrand()).thenReturn(brand);
        when(cannedReplyRepository.findById(3L)).thenReturn(Optional.of(reply));
        when(cannedReplyRepository.save(reply)).thenReturn(reply);

        CannedReplyResponse response = chatService.updateCannedReply(3L, CannedReplyRequest.builder()
                .title("Mới")
                .content(" Nội dung mới ")
                .build());

        assertEquals("Mới", response.getTitle());
        assertEquals("Nội dung mới", reply.getContent());
    }

    @Test
    void updateAndDeleteCannedReplyRejectOtherBrand() {
        Brand ownBrand = Brand.builder().id(5L).name("Brand").isActive(true).build();
        Brand otherBrand = Brand.builder().id(6L).name("Other").isActive(true).build();
        CannedReplyEntity reply = CannedReplyEntity.builder()
                .id(3L).brand(otherBrand).title("Mẫu").content("Nội dung").build();
        when(staffBrandAccessService.requireCurrentStaffBrand()).thenReturn(ownBrand);
        when(cannedReplyRepository.findById(3L)).thenReturn(Optional.of(reply));

        assertThrows(UnauthorizedException.class, () -> chatService.updateCannedReply(3L,
                CannedReplyRequest.builder().title("x").content("y").build()));
        assertThrows(UnauthorizedException.class, () -> chatService.deleteCannedReply(3L));

        verify(cannedReplyRepository, never()).save(any(CannedReplyEntity.class));
        verify(cannedReplyRepository, never()).delete(any(CannedReplyEntity.class));
    }

    @Test
    void sendVoucherMessageRejectsExpiredVoucher() {
        authenticateAsStaff(12L);
        Account staff = account(12L);
        staff.setRole(Role.STAFF);
        ChatConversationEntity conversation = conversation(50L, account(10L));
        Voucher expired = Voucher.builder()
                .id(3L)
                .code("OLD")
                .status(VoucherStatus.ACTIVE)
                .startDate(Instant.now().minusSeconds(7200))
                .endDate(Instant.now().minusSeconds(3600))
                .usedQuantity(null)
                .totalQuantity(10)
                .build();
        when(accountRepository.findById(12L)).thenReturn(Optional.of(staff));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));
        when(staffBrandAccessService.requireCurrentStaffBrand()).thenReturn(conversation.getBrand());
        when(voucherRepository.findById(3L)).thenReturn(Optional.of(expired));

        assertThrows(InvalidRequestException.class, () -> chatService.sendVoucherMessage(
                VoucherMessageRequest.builder()
                        .conversationId(50L)
                        .voucherId(3L)
                        .build()));

        verify(messageRepository, never()).save(any(ChatMessageEntity.class));
    }

    @Test
    void sendVoucherMessageFromStaffPersistsVoucherCard() {
        authenticateAsStaff(12L);
        Account staff = account(12L);
        staff.setRole(Role.STAFF);
        ChatConversationEntity conversation = conversation(50L, account(10L));
        Voucher voucher = Voucher.builder()
                .id(4L)
                .code("FOREO10")
                .status(VoucherStatus.ACTIVE)
                .startDate(Instant.now().minusSeconds(3600))
                .endDate(Instant.now().plusSeconds(86400))
                .usedQuantity(0)
                .totalQuantity(10)
                .build();
        when(accountRepository.findById(12L)).thenReturn(Optional.of(staff));
        when(conversationRepository.findById(50L)).thenReturn(Optional.of(conversation));
        when(staffBrandAccessService.requireCurrentStaffBrand()).thenReturn(conversation.getBrand());
        when(voucherRepository.findById(4L)).thenReturn(Optional.of(voucher));
        when(messageRepository.save(any(ChatMessageEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(conversationRepository.save(any(ChatConversationEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = chatService.sendVoucherMessage(VoucherMessageRequest.builder()
                .conversationId(50L)
                .voucherId(4L)
                .content("Tặng bạn mã giảm giá")
                .build());

        assertEquals(com.carevia.chat.entity.ChatMessage.MessageType.VOUCHER, response.getType());
        assertEquals("FOREO10", response.getVoucher().getCode());
        assertEquals(true, response.getVoucher().isValid());
        assertEquals(MessageSender.BRAND, response.getSender());
        assertEquals("🎟️ Voucher FOREO10", conversation.getLastMessage());
    }

    private void authenticateAsStaff(Long accountId) {
        CustomUserDetails principal = new CustomUserDetails(
                accountId,
                "staff",
                "",
                List.of(new SimpleGrantedAuthority(Role.STAFF.name())));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal, "token", principal.getAuthorities()));
    }

    private Account account(Long id) {
        return Account.builder()
                .id(id)
                .username("client-" + id)
                .role(Role.CLIENT)
                .status(AccountStatus.ACTIVE)
                .build();
    }

    private ChatConversationEntity conversation(Long id, Account client) {
        return ChatConversationEntity.builder()
                .id(id)
                .client(client)
                .brand(Brand.builder().id(5L).name("Brand").isActive(true).build())
                .build();
    }
}
