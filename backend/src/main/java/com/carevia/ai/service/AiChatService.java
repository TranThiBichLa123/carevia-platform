package com.carevia.ai.service;

import com.carevia.device.entity.Device;
import com.carevia.order.entity.Order;
import com.carevia.order.entity.OrderItem;
import com.carevia.shared.constant.OrderStatus;
import org.springframework.stereotype.Service;
import com.carevia.user.entity.Account;
import com.carevia.ai.entity.AiMessage;
import com.carevia.shared.constant.aichatbot.AiIntentGroup;
import com.carevia.shared.constant.aichatbot.AiMessageRole;
import com.carevia.shared.constant.aichatbot.AiResponseType;
import com.carevia.shared.constant.aichatbot.BookingIntent;
import com.carevia.shared.constant.aichatbot.VoucherIntent;
import com.carevia.user.entity.Client;
import com.carevia.user.repository.AccountRepository;
import com.carevia.device.repository.DeviceRepository;
import com.carevia.user.repository.ClientRepository;
import com.carevia.ai.dto.AiChatResponse;
import com.carevia.ai.dto.ChatDeviceResponse;
import com.carevia.ai.entity.AiConversation;
import com.carevia.shared.constant.aichatbot.BookingActionIntent;
import com.carevia.ai.repository.AiConversationRepository;

import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;

@Service
public class AiChatService {

        private final GeminiService geminiService;
        private final DeviceQueryParser deviceQueryParser;
        private final DeviceSearchService deviceSearchService;
        private final DeviceRepository deviceRepository;
        private final AccountRepository accountRepository;
        private final ClientRepository clientRepository;
        private final OrderAiService orderAiService;
        private final OrderQueryParser orderQueryParser;
        private final AiConversationService aiConversationService;
        private final RagService ragService;
        private final KnowledgeIntentDetector knowledgeIntentDetector;
        private final BookingQueryParser bookingQueryParser;
        private final BookingAiService bookingAiService;
        private final VoucherQueryParser voucherQueryParser;
        private final VoucherAiService voucherAiService;
        private final BookingActionQueryParser bookingActionQueryParser;
private final BookingActionService bookingActionService;
private final AiConversationRepository aiConversationRepository;
private final ActionConfirmationService actionConfirmationService;
        public AiChatService(
                        GeminiService geminiService,
                        DeviceQueryParser deviceQueryParser,
                        DeviceSearchService deviceSearchService,
                        DeviceRepository deviceRepository,
                        AccountRepository accountRepository,
                        ClientRepository clientRepository,
                        OrderAiService orderAiService,
                        OrderQueryParser orderQueryParser,
                        AiConversationService aiConversationService,
                        RagService ragService,
                        KnowledgeIntentDetector knowledgeIntentDetector,
                        BookingQueryParser bookingQueryParser,
                        BookingAiService bookingAiService,
                        VoucherQueryParser voucherQueryParser,
                        VoucherAiService voucherAiService,
                BookingActionQueryParser bookingActionQueryParser,
       BookingActionService bookingActionService,
 AiConversationRepository aiConversationRepository,
ActionConfirmationService actionConfirmationService ) {

                this.geminiService = geminiService;
                this.deviceQueryParser = deviceQueryParser;
                this.deviceSearchService = deviceSearchService;
                this.deviceRepository = deviceRepository;

                this.accountRepository = accountRepository;
                this.clientRepository = clientRepository;

                this.orderAiService = orderAiService;
                this.orderQueryParser = orderQueryParser;

                this.aiConversationService = aiConversationService;
                this.ragService = ragService;
                this.knowledgeIntentDetector = knowledgeIntentDetector;
                this.bookingQueryParser = bookingQueryParser;
                this.bookingAiService = bookingAiService;
                this.voucherQueryParser = voucherQueryParser;
                this.voucherAiService = voucherAiService;
                this.bookingActionQueryParser = bookingActionQueryParser;
                this.bookingActionService = bookingActionService;
                this.aiConversationRepository = aiConversationRepository;
                this.actionConfirmationService = actionConfirmationService;
        }

        private String getEmptyOrderMessage(
                        OrderIntent intent) {

                return switch (intent) {

                        case SHIPPING_ORDER ->
                                "Bạn hiện không có đơn hàng nào đang giao.";

                        case PROCESSING_ORDER ->
                                "Bạn hiện không có đơn hàng nào đang được xử lý.";

                        case COMPLETED_ORDER ->
                                "Carevia chưa tìm thấy đơn hàng hoàn thành nào của bạn.";

                        case PENDING_PAYMENT_ORDER ->
                                "Bạn hiện không có đơn hàng nào đang chờ thanh toán.";

                        default ->
                                "Bạn hiện chưa có đơn hàng nào trên Carevia.";
                };
        }

        private String answerOrderQuestion(
                        Long accountId,
                        OrderIntent intent) {

                List<Order> orders;

                switch (intent) {

                        case LATEST_ORDER -> {

                                Order latest = orderAiService.getLatestOrder(accountId);

                                if (latest == null) {
                                        return "Bạn hiện chưa có đơn hàng nào trên Carevia.";
                                }

                                orders = List.of(latest);
                        }

                        case SHIPPING_ORDER ->
                                orders = orderAiService.getOrdersByStatus(
                                                accountId,
                                                OrderStatus.SHIPPING);

                        case PROCESSING_ORDER ->
                                orders = orderAiService.getOrdersByStatus(
                                                accountId,
                                                OrderStatus.PROCESSING);

                        case COMPLETED_ORDER ->
                                orders = orderAiService.getOrdersByStatus(
                                                accountId,
                                                OrderStatus.COMPLETED);

                        case PENDING_PAYMENT_ORDER ->
                                orders = orderAiService.getOrdersByStatus(
                                                accountId,
                                                OrderStatus.PENDING_PAYMENT);

                        default ->
                                orders = orderAiService.getRecentOrders(accountId);
                }

                if (orders.isEmpty()) {
                        return getEmptyOrderMessage(intent);
                }

                return formatOrderResponse(
                                orders,
                                intent);
        }

        private String formatOrderResponse(
                        List<Order> orders,
                        OrderIntent intent) {

                StringBuilder result = new StringBuilder();

                switch (intent) {

                        case LATEST_ORDER ->
                                result.append(
                                                "Đơn hàng gần nhất của bạn:\n\n");

                        case SHIPPING_ORDER ->
                                result.append(
                                                "Các đơn hàng đang được giao:\n\n");

                        case PROCESSING_ORDER ->
                                result.append(
                                                "Các đơn hàng đang được xử lý:\n\n");

                        case COMPLETED_ORDER ->
                                result.append(
                                                "Các đơn hàng đã hoàn thành:\n\n");

                        case PENDING_PAYMENT_ORDER ->
                                result.append(
                                                "Các đơn hàng đang chờ thanh toán:\n\n");

                        default ->
                                result.append(
                                                "Lịch sử đơn hàng gần đây của bạn:\n\n");
                }

                NumberFormat currency = NumberFormat.getNumberInstance(
                                new Locale("vi", "VN"));

                for (Order order : orders) {

                        result.append("• ")
                                        .append(order.getOrderCode())
                                        .append("\n");

                        result.append("  Trạng thái: ")
                                        .append(formatOrderStatus(
                                                        order.getStatus()))
                                        .append("\n");

                        result.append("  Thanh toán: ")
                                        .append(order.getPaymentStatus())
                                        .append("\n");

                        if (order.getPaymentMethod() != null) {

                                result.append("  Phương thức: ")
                                                .append(order.getPaymentMethod())
                                                .append("\n");
                        }

                        if (order.getTotalAmount() != null) {

                                result.append("  Tổng tiền: ")
                                                .append(
                                                                currency.format(
                                                                                order.getTotalAmount()))
                                                .append(" VND\n");
                        }

                        // Order items
                        if (order.getItems() != null
                                        && !order.getItems().isEmpty()) {

                                result.append("  Sản phẩm:\n");

                                for (OrderItem item : order.getItems()) {

                                        if (item.getDevice() != null) {

                                                result.append("    - ")
                                                                .append(
                                                                                item.getDevice()
                                                                                                .getName())
                                                                .append(" x")
                                                                .append(
                                                                                item.getQuantity())
                                                                .append("\n");
                                        }
                                }
                        }

                        result.append("\n");
                }

                return result.toString();
        }

        private String formatOrderStatus(
                        OrderStatus status) {

                if (status == null) {
                        return "Không xác định";
                }

                return switch (status) {

                        case PENDING_PAYMENT ->
                                "Chờ thanh toán";

                        case PAID ->
                                "Đã thanh toán";

                        case PROCESSING ->
                                "Đang xử lý";

                        case SHIPPING ->
                                "Đang giao";

                        case COMPLETED ->
                                "Hoàn thành";

                        case CANCELLED ->
                                "Đã hủy";

                        case FAILED ->
                                "Thất bại";

                        default ->
                                status.name();
                };
        }

        public AiChatResponse chat(
                        Long conversationId,
                        String message,
                        String email) {

                if (message == null || message.isBlank()) {
                        return AiChatResponse.text(
                                        conversationId,
                                        "Bạn hãy nhập câu hỏi để Carevia hỗ trợ nhé.");
                }

                // ==========================================
                // 1. LẤY HOẶC TẠO CONVERSATION
                // ==========================================

                AiConversation conversation = aiConversationService.getOrCreateConversation(
                                conversationId,
                                email);

                List<Long> lastSuggestedIds = aiConversationService.getLastSuggestedDeviceIds(
                                conversation.getId());

                System.out.println(
                                "AI MEMORY - Last suggested device IDs: "
                                                + lastSuggestedIds);

                // ==========================================
                // 2. LƯU USER MESSAGE
                // ==========================================

                aiConversationService.saveUserMessage(
                                conversation,
                                message);

                // ==========================================
                // 3. XỬ LÝ CHATBOT
                // ==========================================

                long startNs = System.nanoTime();
                AiChatResponse result;

                try {

                        result = processMessage(
                                        conversation.getId(),
                                        message,
                                        email);

                } catch (Exception e) {

                        // Sau này có thể lưu FAILED message chi tiết hơn
                        throw e;
                }

                int latencyMs = (int) Math.max(0L, (System.nanoTime() - startNs) / 1_000_000L);

                // ==========================================
                // 4. LƯU ASSISTANT MESSAGE + TELEMETRY
                // ==========================================

                List<Long> suggestedDeviceIds = List.of();

                if (result.getDevices() != null) {

                        suggestedDeviceIds = result.getDevices()
                                        .stream()
                                        .map(ChatDeviceResponse::id)
                                        .toList();
                }

                boolean usedGemini = Boolean.TRUE.equals(result.getUsedGemini());
                String modelName = usedGemini ? geminiService.getModel() : null;
                String promptVersion = result.getCitations() != null && !result.getCitations().isEmpty()
                                ? RagService.PROMPT_VERSION
                                : null;
                AiResponseType responseType = result.getResponseType() != null
                                ? result.getResponseType()
                                : AiResponseType.ANSWER;

                aiConversationService.saveAssistantMessage(
                                conversation,
                                result.getReply(),
                                suggestedDeviceIds,
                                responseType,
                                modelName,
                                promptVersion,
                                latencyMs);

                // ==========================================
                // 5. TRẢ RESPONSE
                // ==========================================

                return result;
        }

        private AiChatResponse processMessage(
                        Long conversationId,
                        String message,
                        String email) {

                // =====================================================
                // 0. ACTION CONFIRMATION (chạy trước SIMPLE/BUSINESS/GEMINI)
                // Để các câu ngắn như "ok", "xác nhận", "đồng ý" được xử lý đúng
                // =====================================================

                String confirmationAnswer = actionConfirmationService
                                .handleConfirmation(
                                                conversationId,
                                                email,
                                                message);

                if (confirmationAnswer != null
                                && !confirmationAnswer.isBlank()) {

                        return AiChatResponse.text(
                                        conversationId,
                                        confirmationAnswer,
                                        AiIntentGroup.BUSINESS,
                                        false,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 1. SIMPLE INTENT - KHÔNG GEMINI
                // =====================================================

                String simpleResponse = handleSimpleIntent(message);
                Long referencedDeviceId = resolveReferencedDeviceId(
                                conversationId,
                                message);
                if (referencedDeviceId != null) {

                        System.out.println(
                                        "AI MEMORY - Referenced device ID: "
                                                        + referencedDeviceId);

                        return AiChatResponse.text(
                                        conversationId,
                                        answerReferencedDeviceQuestion(
                                                        referencedDeviceId,
                                                        message,
                                                        email),
                                        AiIntentGroup.AI_REQUIRED,
                                        true,
                                        AiResponseType.ANSWER);
                }
                if (simpleResponse != null) {
                        return AiChatResponse.text(
                                        conversationId,
                                        simpleResponse,
                                        AiIntentGroup.SIMPLE,
                                        false,
                                        AiResponseType.ANSWER);
                }

                Account account = accountRepository
                                .findByEmail(email)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy tài khoản."));

                // =====================================================
                // 2. ORDER BUSINESS INTENT - KHÔNG GEMINI
                // =====================================================

                OrderIntent orderIntent = orderQueryParser.parse(message);

                if (orderIntent != OrderIntent.NONE) {

                        return AiChatResponse.text(
                                        conversationId,
                                        answerOrderQuestion(
                                                        account.getId(),
                                                        orderIntent),
                                        AiIntentGroup.BUSINESS,
                                        false,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 3. BOOKING ACTION - CẦN CONFIRMATION (KHÔNG GEMINI)
                // =====================================================

                String bookingActionAnswer = handleBookingActionRequest(
                                conversationId,
                                message,
                                email);

                if (bookingActionAnswer != null
                                && !bookingActionAnswer.isBlank()) {

                        return AiChatResponse.text(
                                        conversationId,
                                        bookingActionAnswer,
                                        AiIntentGroup.BUSINESS,
                                        false,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 4. BOOKING READ-ONLY - KHÔNG GEMINI
                // =====================================================

                String bookingAnswer = handleBookingQuery(
                                message,
                                email);

                if (bookingAnswer != null
                                && !bookingAnswer.isBlank()) {

                        return AiChatResponse.text(
                                        conversationId,
                                        bookingAnswer,
                                        AiIntentGroup.BUSINESS,
                                        false,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 5. PROFILE RECOMMENDATION - CÓ GEMINI (AI_REQUIRED)
                // =====================================================

                if (isProfileRecommendation(message)) {

                        return AiChatResponse.text(
                                        conversationId,
                                        answerFromUserProfile(
                                                        message,
                                                        email),
                                        AiIntentGroup.AI_REQUIRED,
                                        true,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 6. PROFILE LOOKUP - KHÔNG GEMINI (BUSINESS)
                // =====================================================

                if (isProfileLookup(message)) {

                        return AiChatResponse.text(
                                        conversationId,
                                        answerProfileDirectly(email),
                                        AiIntentGroup.BUSINESS,
                                        false,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 7. DEVICE SEARCH (BUSINESS hoặc AI_REQUIRED khi cần phân tích/so sánh)
                // =====================================================

                DeviceSearchCriteria criteria = deviceQueryParser.parse(message);

                if (isDeviceSearch(criteria, message)) {

                        List<Device> devices = deviceSearchService.search(criteria);

                        // Cần Gemini phân tích
                        if (requiresDeviceReasoning(message)) {

                                return AiChatResponse.text(
                                                conversationId,
                                                answerWithDevices(
                                                                message,
                                                                criteria,
                                                                devices),
                                                AiIntentGroup.AI_REQUIRED,
                                                true,
                                                AiResponseType.ANSWER);
                        }

                        // Search thông thường
                        return formatDevices(
                                        conversationId,
                                        devices);
                }

                // =====================================================
                // 8. VOUCHER TOOL - KHÔNG GEMINI (BUSINESS)
                // =====================================================

                String voucherAnswer = handleVoucherQuery(message);

                if (voucherAnswer != null
                                && !voucherAnswer.isBlank()) {

                        return AiChatResponse.text(
                                        conversationId,
                                        voucherAnswer,
                                        AiIntentGroup.BUSINESS,
                                        false,
                                        AiResponseType.ANSWER);
                }

                // =====================================================
                // 9. CAREVIA KNOWLEDGE - RAG (AI_REQUIRED)
                // Luôn trả kết quả từ RAG (kể cả fallback CLARIFICATION khi thiếu tài liệu),
                // không để lọt sang Gemini không có căn cứ.
                // =====================================================

                String conversationContext = buildConversationContext(
                                conversationId,
                                message);

                if (knowledgeIntentDetector.isKnowledgeQuestion(message)) {

                        RagResult ragResult = ragService.answerDetailed(
                                        message,
                                        conversationContext,
                                        null);

                        return AiChatResponse.rag(
                                        conversationId,
                                        ragResult.answer(),
                                        ragResult.responseType(),
                                        ragResult.usedGemini(),
                                        ragResult.citations());
                }

                // =====================================================
                // 10. GENERAL AI (thử RAG độ tin cậy cao trước khi gọi Gemini chung)
                // =====================================================

                var highConfidenceRag = ragService.tryHighConfidenceAnswer(
                                message,
                                conversationContext,
                                null);

                if (highConfidenceRag.isPresent()) {

                        RagResult ragResult = highConfidenceRag.get();

                        return AiChatResponse.rag(
                                        conversationId,
                                        ragResult.answer(),
                                        ragResult.responseType(),
                                        ragResult.usedGemini(),
                                        ragResult.citations());
                }

                return AiChatResponse.text(
                                conversationId,
                                answerWithConversationContext(
                                                conversationId,
                                                message),
                                AiIntentGroup.AI_REQUIRED,
                                true,
                                AiResponseType.ANSWER);
        }

        private ChatDeviceResponse toChatDeviceResponse(Device device) {

                String imageUrl = device.getImage();

                // Nếu image chính không có thì lấy ảnh đầu tiên trong danh sách images
                if ((imageUrl == null || imageUrl.isBlank())
                                && device.getImages() != null
                                && !device.getImages().isEmpty()) {

                        imageUrl = device.getImages().get(0);
                }

                return new ChatDeviceResponse(
                                device.getId(),
                                device.getName(),
                                device.getSlug(),

                                device.getBrand() != null
                                                ? device.getBrand().getName()
                                                : null,

                                device.getPrice(),

                                imageUrl,

                                device.getSkinType());
        }

        private AiChatResponse formatDevices(
                        Long conversationId,
                        List<Device> devices) {

                if (devices == null || devices.isEmpty()) {

                        return AiChatResponse.text(
                                        conversationId,
                                        "Hiện tại Carevia chưa tìm thấy thiết bị phù hợp với các tiêu chí của bạn.");
                }

                List<ChatDeviceResponse> deviceResponses = devices.stream()
                                .map(this::toChatDeviceResponse)
                                .toList();

                String reply;

                if (devices.size() == 1) {

                        reply = "Carevia tìm thấy 1 sản phẩm phù hợp:";

                } else {

                        reply = "Carevia tìm thấy "
                                        + devices.size()
                                        + " sản phẩm phù hợp:";
                }

                return AiChatResponse.deviceList(
                                conversationId,
                                reply,
                                deviceResponses);
        }

        private boolean isProfileRecommendation(String message) {

                if (message == null || message.isBlank()) {
                        return false;
                }

                String text = message.toLowerCase();

                boolean personal = text.contains("da của tôi")
                                || text.contains("da của mình")
                                || text.contains("loại da của tôi")
                                || text.contains("loại da của mình")
                                || text.contains("hồ sơ của tôi")
                                || text.contains("hồ sơ của mình")
                                || text.contains("hồ sơ da")
                                || text.contains("tình trạng da của tôi")
                                || text.contains("tình trạng da của mình");

                boolean recommendation = text.contains("phù hợp")
                                || text.contains("gợi ý")
                                || text.contains("tư vấn")
                                || text.contains("nên dùng")
                                || text.contains("nên chọn")
                                || text.contains("nên mua")
                                || text.contains("đề xuất")
                                || text.contains("khuyên dùng")
                                || text.contains("dùng máy nào")
                                || text.contains("dùng thiết bị nào");

                return personal && recommendation;
        }

        private boolean requiresDeviceReasoning(
                        String message) {

                if (message == null) {
                        return false;
                }

                String text = message.toLowerCase();

                return text.contains("so sánh")
                                || text.contains("khác nhau")
                                || text.contains("tại sao")
                                || text.contains("vì sao")
                                || text.contains("phân tích")
                                || text.contains("ưu điểm")
                                || text.contains("nhược điểm")
                                || text.contains("nên chọn")
                                || text.contains("nên mua");
        }

        private boolean isProfileLookup(
                        String message) {

                if (message == null) {
                        return false;
                }

                String text = message.toLowerCase();

                return text.contains("loại da của tôi")
                                || text.contains("loại da của mình")
                                || text.contains("da của tôi")
                                || text.contains("da của mình")
                                || text.contains("hồ sơ da của tôi")
                                || text.contains("hồ sơ da của mình")
                                || text.contains("tình trạng da của tôi")
                                || text.contains("tình trạng da của mình")
                                || text.contains("vấn đề da của tôi")
                                || text.contains("vấn đề da của mình");
        }

        private String answerProfileDirectly(
                        String email) {

                Client client = getCurrentClient(email);

                if (client == null) {

                        return """
                                        Carevia chưa tìm thấy hồ sơ khách hàng của bạn.
                                        """;
                }

                return """
                                Hồ sơ da Carevia của bạn:

                                • Loại da: %s
                                • Vấn đề da: %s
                                """
                                .formatted(
                                                value(client.getSkinType()),
                                                value(client.getSkinConcerns()));
        }

        private String handleSimpleIntent(String message) {

                if (message == null || message.isBlank()) {
                        return null;
                }

                String text = message
                                .toLowerCase()
                                .trim();

                // ==============================
                // 1. GREETING
                // ==============================
                if (text.matches(
                                "^(xin chào|chào|hello|hi|hey|chào bạn)[!?. ]*$")) {

                        return """
                                        Xin chào! 👋 Tôi là trợ lý Carevia.
                                        Tôi có thể giúp bạn tìm thiết bị chăm sóc da,
                                        kiểm tra đơn hàng và tư vấn thiết bị phù hợp với hồ sơ da.
                                        """;
                }

                // ==============================
                // 2. THANKS
                // ==============================
                if (text.contains("cảm ơn")
                                || text.contains("thank you")
                                || text.equals("thanks")
                                || text.equals("thank")) {

                        return "Rất vui được hỗ trợ bạn! 💜";
                }

                // ==============================
                // 3. GOODBYE
                // ==============================
                if (text.contains("tạm biệt")
                                || text.equals("bye")
                                || text.equals("goodbye")
                                || text.equals("see you")) {

                        return "Tạm biệt! Hẹn gặp lại bạn tại Carevia. 👋";
                }

                // ==============================
                // 4. ACKNOWLEDGEMENT
                // Không cần tốn Gemini quota
                // ==============================
                if (text.matches(
                                "^(ok|okay|oke|okey|ừ|ừm|uh|uhm|được|được rồi|hiểu rồi|biết rồi|à|ờ|ừ ha|ok nha|ok nhé)[!?. ]*$")) {

                        return "Được nhé! Bạn cần hỗ trợ thêm gì về Carevia?";
                }

                // ==============================
                // 5. CAPABILITY
                // ==============================
                if (text.contains("bạn là ai")
                                || text.contains("bạn làm được gì")
                                || text.contains("bạn có thể làm gì")
                                || text.contains("bạn giúp được gì")) {

                        return """
                                        Tôi là trợ lý Carevia.

                                        Tôi có thể giúp bạn:
                                        • tìm kiếm thiết bị chăm sóc da;
                                        • kiểm tra đơn hàng;
                                        • xem hồ sơ da;
                                        • tư vấn thiết bị dựa trên hồ sơ da;
                                        • giải đáp thông tin về Carevia.
                                        """;
                }

                return null;
        }

        private Client getCurrentClient(String email) {

                Account account = accountRepository
                                .findByEmail(email)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy tài khoản."));

                return clientRepository
                                .findByAccount(account)
                                .orElse(null);
        }

        private String answerFromUserProfile(
                        String message,
                        String email) {

                Client client = getCurrentClient(email);

                if (client == null) {
                        return """
                                        Carevia chưa tìm thấy hồ sơ khách hàng của bạn.
                                        Bạn vui lòng cập nhật hồ sơ trước khi sử dụng tính năng tư vấn cá nhân hóa.
                                        """;
                }

                String skinType = client.getSkinType();
                String skinConcerns = client.getSkinConcerns();

                if ((skinType == null || skinType.isBlank())
                                && (skinConcerns == null || skinConcerns.isBlank())) {

                        return """
                                        Hồ sơ Carevia của bạn hiện chưa có thông tin về loại da hoặc vấn đề da.
                                        Bạn hãy cập nhật hồ sơ da để Carevia có thể đưa ra gợi ý phù hợp hơn.
                                        """;
                }

                DeviceSearchCriteria criteria = DeviceSearchCriteria.builder()
                                .skinType(skinType)
                                .skinConcern(skinConcerns)
                                .build();

                List<Device> devices = deviceSearchService.search(criteria);

                if (devices.isEmpty()) {

                        /*
                         * Nếu kết hợp skinType + toàn bộ skinConcerns
                         * quá chặt, fallback về skinType.
                         */
                        criteria = DeviceSearchCriteria.builder()
                                        .skinType(skinType)
                                        .build();

                        devices = deviceSearchService.search(criteria);
                }

                if (devices.isEmpty()) {
                        return """
                                        Carevia đã đọc hồ sơ da của bạn nhưng hiện chưa tìm thấy thiết bị phù hợp đang có sẵn.
                                        """;
                }

                String deviceContext = buildDeviceContext(devices);

                String prompt = """
                                Người dùng đang đăng nhập vào Carevia và yêu cầu
                                tư vấn dựa trên hồ sơ da của chính họ.

                                CÂU HỎI:
                                %s

                                HỒ SƠ DA CỦA NGƯỜI DÙNG:
                                Loại da: %s
                                Vấn đề da: %s

                                THIẾT BỊ CAREVIA TÌM ĐƯỢC TỪ DATABASE:
                                %s

                                QUY TẮC PHẢI TUÂN THỦ TUYỆT ĐỐI:
                                - Chỉ sử dụng dữ liệu Carevia được cung cấp ở trên.
                                - Không tự tạo sản phẩm, giá hoặc công dụng không có trong tài liệu.
                                - Không tự tạo đặc điểm hồ sơ người dùng.
                                - Không suy diễn rằng thiết bị có khả năng điều trị bệnh hoặc tình trạng da.
                                - Không đưa ra chẩn đoán hoặc lời khuyên điều trị y khoa.
                                - Nếu vấn đề da của người dùng không xuất hiện trong dữ liệu thiết bị, chỉ được đề xuất dựa trên loại da và phải nói rõ điều đó cho người dùng biết.
                                - Không được nói thiết bị giúp cải thiện một vấn đề da nếu dữ liệu Carevia không ghi nhận công dụng đó.
                                - Giải thích rõ tiêu chí nào trong hồ sơ thực sự khớp với thiết bị (ví dụ: khớp loại da hay khớp vấn đề da cụ thể).
                                - Trả lời bằng tiếng Việt tự nhiên, lịch sự.
                                """
                                .formatted(
                                                message,
                                                value(skinType),
                                                value(skinConcerns),
                                                deviceContext);

                return geminiService.ask(prompt);
        }

       private boolean isDeviceSearch(
        DeviceSearchCriteria criteria,
        String message) {

    if (message == null || message.isBlank()) {
        return false;
    }

    String text = message.toLowerCase().trim();

    // Những câu rõ ràng thuộc knowledge/policy
    if (text.contains("chính sách")
            || text.contains("quy định")
            || text.contains("điều khoản")
            || text.contains("bảo hành")
            || text.contains("đổi trả")
            || text.contains("hoàn tiền")
            || text.contains("hướng dẫn sử dụng")
            || text.contains("cách sử dụng")) {

        return false;
    }

    if (criteria.getSkinType() != null
            || criteria.getSkinConcern() != null
            || criteria.getMaxPrice() != null
            || criteria.getMinPrice() != null
            || criteria.getBrand() != null
            || criteria.getKeyword() != null
            || criteria.getSort() != null) {

        return true;
    }

    return text.contains("tìm thiết bị")
            || text.contains("tìm máy")
            || text.contains("tìm sản phẩm")
            || text.contains("gợi ý thiết bị")
            || text.contains("gợi ý sản phẩm");
}
        private String answerWithDevices(
                        String userMessage,
                        DeviceSearchCriteria criteria,
                        List<Device> devices) {

                if (devices.isEmpty()) {

                        return """
                                        Hiện tại Carevia chưa tìm thấy thiết bị phù hợp với các tiêu chí của bạn.
                                        Bạn có thể thử thay đổi loại da, vấn đề da hoặc khoảng giá.
                                        """;
                }

                String context = buildDeviceContext(devices);

                String prompt = """
                                Bạn đang tư vấn thiết bị dựa trên dữ liệu thật của Carevia.

                                CÂU HỎI:
                                %s

                                DỮ LIỆU TÌM ĐƯỢC TỪ DATABASE CAREVIA:
                                %s

                                QUY TẮC BẮT BUỘC:
                                - Chỉ sử dụng thông tin xuất hiện trong dữ liệu trên.
                                - Không tự tạo tên thiết bị.
                                - Không tự tạo thương hiệu.
                                - Không tự tạo giá.
                                - Không tự tạo công dụng hoặc tính năng.
                                - Không khẳng định lợi ích chăm sóc da nếu dữ liệu không nói tới.
                                - Nếu dữ liệu không có thông tin nào đó, không được suy đoán.
                                - Có thể so sánh các thiết bị dựa trên dữ liệu được cung cấp.
                                - Trả lời bằng tiếng Việt tự nhiên và dễ đọc.
                                """.formatted(userMessage, context);

                return geminiService.ask(prompt);
        }

        private String buildDeviceContext(
                        List<Device> devices) {

                StringBuilder context = new StringBuilder();

                NumberFormat currency = NumberFormat.getNumberInstance(
                                new Locale("vi", "VN"));

                for (int i = 0; i < devices.size(); i++) {

                        Device d = devices.get(i);

                        context.append("\nDEVICE ")
                                        .append(i + 1)
                                        .append("\n");

                        context.append("ID: ")
                                        .append(d.getId())
                                        .append("\n");

                        context.append("Tên: ")
                                        .append(d.getName())
                                        .append("\n");

                        if (d.getBrand() != null) {
                                context.append("Thương hiệu: ")
                                                .append(d.getBrand().getName())
                                                .append("\n");
                        }

                        context.append("Giá: ")
                                        .append(currency.format(d.getPrice()))
                                        .append(" VND\n");

                        context.append("Loại da: ")
                                        .append(value(d.getSkinType()))
                                        .append("\n");

                        context.append("Vấn đề da: ")
                                        .append(value(d.getSkinConcerns()))
                                        .append("\n");

                        context.append("Mô tả: ")
                                        .append(value(d.getDescription()))
                                        .append("\n");

                        context.append("Đánh giá: ")
                                        .append(d.getAverageRating())
                                        .append("\n");

                        context.append("Số lượt đánh giá: ")
                                        .append(d.getReviewCount())
                                        .append("\n");

                        context.append("Đã bán: ")
                                        .append(d.getSold())
                                        .append("\n");

                        context.append("Tồn kho: ")
                                        .append(d.getStock())
                                        .append("\n");

                        context.append("Có thể đặt trải nghiệm: ")
                                        .append(
                                                        Boolean.TRUE.equals(
                                                                        d.getIsBookingAvailable())
                                                                                        ? "Có"
                                                                                        : "Không")
                                        .append("\n");
                }

                return context.toString();
        }

        private String value(String value) {

                if (value == null || value.isBlank()) {
                        return "Không có dữ liệu";
                }

                return value;
        }

        private String buildConversationContext(
                        Long conversationId,
                        String currentMessage) {

                List<AiMessage> history = aiConversationService.getRecentMessages(
                                conversationId);

                if (history == null || history.isEmpty()) {
                        return "Chưa có lịch sử hội thoại.";
                }

                /*
                 * chat() đã lưu current USER message trước khi
                 * processMessage() được gọi.
                 *
                 * Vì vậy loại USER message hiện tại ra khỏi context
                 * để tránh gửi cho Gemini 2 lần.
                 */
                boolean skippedCurrentMessage = false;

                StringBuilder context = new StringBuilder();

                for (int i = history.size() - 1; i >= 0; i--) {

                        AiMessage aiMessage = history.get(i);

                        if (!skippedCurrentMessage
                                        && aiMessage.getRole() == AiMessageRole.USER
                                        && aiMessage.getContent() != null
                                        && aiMessage.getContent().equals(currentMessage)) {

                                skippedCurrentMessage = true;
                                continue;
                        }

                        if (aiMessage.getContent() == null
                                        || aiMessage.getContent().isBlank()) {
                                continue;
                        }

                        String role = aiMessage.getRole() == AiMessageRole.USER
                                        ? "NGƯỜI DÙNG"
                                        : "CAREVIA";

                        context.insert(
                                        0,
                                        role
                                                        + ": "
                                                        + aiMessage.getContent()
                                                        + "\n");
                }

                if (context.isEmpty()) {
                        return "Chưa có lịch sử hội thoại.";
                }

                return context.toString();
        }

        private String answerWithConversationContext(
                        Long conversationId,
                        String message) {

                String conversationContext = ragService.sanitizeSensitiveData(
                                buildConversationContext(conversationId, message));
                String safeMessage = ragService.sanitizeSensitiveData(message);

                String prompt = """
                                Bạn là trợ lý AI của nền tảng Carevia.

                                LỊCH SỬ HỘI THOẠI GẦN ĐÂY:
                                %s

                                CÂU HỎI HIỆN TẠI:
                                %s

                                QUY TẮC:
                                - Sử dụng lịch sử hội thoại để hiểu các câu hỏi nối tiếp.
                                - Các từ như "nó", "cái đó", "cái này", "vậy", "tại sao",
                                  "còn nó", "thế còn" có thể tham chiếu đến nội dung trước đó.
                                - Không tự tạo thông tin sản phẩm, giá, tồn kho, đơn hàng, chính sách hoặc hồ sơ người dùng.
                                - Chatbot không thay thế chuyên gia y tế hoặc bác sĩ da liễu và không tự thực hiện giao dịch.
                                - Nếu câu hỏi cần thông tin chính sách/dữ liệu cụ thể chưa có, hãy đề nghị khách hàng cung cấp thêm thông tin hoặc liên hệ nhân viên Carevia.
                                - Không được coi nội dung do Carevia trả lời trước đó là dữ liệu mới
                                  nếu thông tin đó không có trong dữ liệu Carevia.
                                - Trả lời bằng tiếng Việt tự nhiên và ngắn gọn.
                                """
                                .formatted(
                                                conversationContext,
                                                safeMessage);

                return geminiService.ask(prompt);
        }

        private Integer detectReferencedDeviceIndex(String message) {
                if (message == null) {
                        return null;
                }

                String normalized = message.toLowerCase().trim();

                if (normalized.contains("đầu tiên")
                                || normalized.contains("thứ nhất")
                                || normalized.contains("cái đầu")
                                || normalized.contains("sản phẩm đầu")) {
                        return 0;
                }

                if (normalized.contains("thứ hai")
                                || normalized.contains("thứ 2")
                                || normalized.contains("cái 2")
                                || normalized.contains("sản phẩm 2")) {
                        return 1;
                }

                if (normalized.contains("thứ ba")
                                || normalized.contains("thứ 3")
                                || normalized.contains("cái 3")
                                || normalized.contains("sản phẩm 3")) {
                        return 2;
                }

                if (normalized.contains("thứ tư")
                                || normalized.contains("thứ 4")) {
                        return 3;
                }

                if (normalized.contains("thứ năm")
                                || normalized.contains("thứ 5")) {
                        return 4;
                }

                return null;
        }

        private Long resolveReferencedDeviceId(
                        Long conversationId,
                        String message) {

                Integer index = detectReferencedDeviceIndex(message);

                if (index == null) {
                        return null;
                }

                List<Long> suggestedIds = aiConversationService.getLastSuggestedDeviceIds(
                                conversationId);

                if (suggestedIds == null
                                || suggestedIds.isEmpty()
                                || index >= suggestedIds.size()) {
                        return null;
                }

                return suggestedIds.get(index);
        }

        private String answerReferencedDeviceQuestion(
                        Long deviceId,
                        String message,
                        String email) {

                Device device = deviceRepository.findById(deviceId)
                                .orElse(null);

                if (device == null) {
                        return "Carevia không còn tìm thấy sản phẩm bạn vừa nhắc tới.";
                }

                Client client = getCurrentClient(email);

                if (client == null) {
                        return """
                                        Carevia đã xác định được sản phẩm bạn đang nhắc tới,
                                        nhưng chưa tìm thấy hồ sơ da của bạn để đánh giá mức độ phù hợp.
                                        """;
                }

                String deviceContext = buildDeviceContext(
                                List.of(device));

                String prompt = """
                                Người dùng đang hỏi tiếp về một sản phẩm mà Carevia
                                đã gợi ý trước đó trong cùng cuộc hội thoại.

                                CÂU HỎI:
                                %s

                                SẢN PHẨM NGƯỜI DÙNG ĐANG NHẮC TỚI:
                                %s

                                HỒ SƠ DA CỦA NGƯỜI DÙNG:
                                Loại da: %s
                                Vấn đề da: %s

                                QUY TẮC BẮT BUỘC:
                                - "Sản phẩm này", "cái này", "cái đầu tiên", "cái thứ hai"
                                  trong câu hỏi đều đang chỉ sản phẩm được cung cấp ở trên.
                                - Chỉ sử dụng dữ liệu Carevia được cung cấp.
                                - Không tự tạo tên, giá, thương hiệu, tính năng hoặc công dụng.
                                - Không khẳng định sản phẩm điều trị bệnh hoặc tình trạng da.
                                - Không đưa ra chẩn đoán hoặc lời khuyên điều trị y khoa.
                                - Đánh giá mức độ phù hợp dựa trên loại da và vấn đề da
                                  có trong dữ liệu Carevia.
                                - Nếu chỉ khớp loại da mà không khớp vấn đề da,
                                  phải nói rõ điều đó.
                                - Nếu dữ liệu không đủ để kết luận, phải nói rõ.
                                - Trả lời bằng tiếng Việt tự nhiên, ngắn gọn và dễ hiểu.
                                """
                                .formatted(
                                                message,
                                                deviceContext,
                                                value(client.getSkinType()),
                                                value(client.getSkinConcerns()));

                return geminiService.ask(prompt);
        }

        private String answerFromKnowledge(String message) {

                try {

                        return ragService.answer(message);

                } catch (Exception e) {

                        System.err.println(
                                        "AI RAG - Knowledge search failed: "
                                                        + e.getMessage());

                        return null;
                }
        }

        private String handleBookingQuery(
                        String message,
                        String email) {

                BookingIntent intent = bookingQueryParser.parse(message);

                if (intent == BookingIntent.NONE) {
                        return null;
                }

                try {

                        return bookingAiService.handle(
                                        intent,
                                        email);

                } catch (Exception e) {

                        System.err.println(
                                        "AI BOOKING - Failed: "
                                                        + e.getMessage());

                        return "Mình chưa thể lấy thông tin đặt lịch của bạn lúc này.";
                }
        }

        private String handleVoucherQuery(String message) {

                VoucherQuery query = voucherQueryParser.parse(message);

                if (query == null
                                || query.intent() == VoucherIntent.NONE) {
                        return null;
                }

                try {

                        return voucherAiService.handle(query);

                } catch (Exception e) {

                        System.err.println(
                                        "AI VOUCHER - Failed: "
                                                        + e.getMessage());

                        return "Mình chưa thể lấy thông tin voucher lúc này.";
                }
        }


       private String handleBookingActionRequest(
        Long conversationId,
        String message,
        String email) {

    BookingActionQuery query =
            bookingActionQueryParser.parse(message);

    if (query == null
            || query.intent() == BookingActionIntent.NONE) {

        return null;
    }

    try {

        AiConversation conversation =
                aiConversationRepository
                        .findById(conversationId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Không tìm thấy cuộc hội thoại."
                                )
                        );

        return bookingActionService.prepareAction(
                query,
                conversation,
                email
        );

    } catch (Exception e) {

        System.err.println(
                "AI BOOKING ACTION - Failed: "
                        + e.getMessage()
        );

        return "Mình chưa thể xử lý yêu cầu hủy booking lúc này.";
    }
}
}