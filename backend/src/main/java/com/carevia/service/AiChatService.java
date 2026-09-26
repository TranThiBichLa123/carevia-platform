package com.carevia.service;

import com.carevia.core.domain.Device;
import com.carevia.service.ai.DeviceQueryParser;
import com.carevia.service.ai.DeviceSearchCriteria;
import com.carevia.service.ai.DeviceSearchService;
import com.carevia.service.ai.OrderAiService;
import com.carevia.service.ai.OrderQueryParser;
import com.carevia.core.domain.Order;
import com.carevia.core.domain.OrderItem;
import com.carevia.service.ai.OrderIntent;
import com.carevia.shared.constant.OrderStatus;
import org.springframework.stereotype.Service;
import com.carevia.core.domain.Account;
import com.carevia.core.domain.Client;
import com.carevia.core.repository.AccountRepository;
import com.carevia.core.repository.ClientRepository;
import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;

@Service
public class AiChatService {

    private final GeminiService geminiService;
    private final DeviceQueryParser deviceQueryParser;
    private final DeviceSearchService deviceSearchService;

    private final AccountRepository accountRepository;
    private final ClientRepository clientRepository;
    private final OrderAiService orderAiService;
    private final OrderQueryParser orderQueryParser;

    public AiChatService(
            GeminiService geminiService,
            DeviceQueryParser deviceQueryParser,
            DeviceSearchService deviceSearchService,
            AccountRepository accountRepository,
            ClientRepository clientRepository,
            OrderAiService orderAiService,
            OrderQueryParser orderQueryParser) {

        this.geminiService = geminiService;
        this.deviceQueryParser = deviceQueryParser;
        this.deviceSearchService = deviceSearchService;

        this.accountRepository = accountRepository;
        this.clientRepository = clientRepository;

        this.orderAiService = orderAiService;
        this.orderQueryParser = orderQueryParser;
    }

    private String buildOrderContext(List<Order> orders) {

        StringBuilder context = new StringBuilder();

        for (int i = 0; i < orders.size(); i++) {

            Order order = orders.get(i);

            context.append("\n====================\n");
            context.append("ORDER ").append(i + 1).append("\n");

            context.append("Mã đơn: ")
                    .append(order.getOrderCode())
                    .append("\n");

            context.append("Trạng thái đơn: ")
                    .append(order.getStatus())
                    .append("\n");

            context.append("Trạng thái thanh toán: ")
                    .append(order.getPaymentStatus())
                    .append("\n");

            context.append("Phương thức thanh toán: ")
                    .append(
                            order.getPaymentMethod() != null
                                    ? order.getPaymentMethod()
                                    : "Không có dữ liệu")
                    .append("\n");

            context.append("Tạm tính: ")
                    .append(order.getSubtotal())
                    .append(" VND\n");

            context.append("Giảm giá: ")
                    .append(order.getDiscountAmount())
                    .append(" VND\n");

            context.append("Phí vận chuyển: ")
                    .append(order.getShippingFee())
                    .append(" VND\n");

            context.append("Tổng tiền: ")
                    .append(order.getTotalAmount())
                    .append(" VND\n");

            context.append(
                    "Ngày tạo đơn (không phải ngày thanh toán/hoàn thành): ")
                    .append(order.getCreatedAt())
                    .append("\n");

            // ==============================
            // ORDER ITEMS
            // ==============================

            if (order.getItems() == null
                    || order.getItems().isEmpty()) {

                context.append("Sản phẩm/dịch vụ: Không có dữ liệu\n");
                continue;
            }

            context.append("Chi tiết đơn hàng:\n");

            int itemIndex = 1;

            for (OrderItem item : order.getItems()) {

                context.append("  ITEM ")
                        .append(itemIndex++)
                        .append("\n");

                // DEVICE
                if (item.getDevice() != null) {

                    Device device = item.getDevice();

                    context.append("  Loại: DEVICE\n");

                    context.append("  Device ID: ")
                            .append(device.getId())
                            .append("\n");

                    context.append("  Tên thiết bị: ")
                            .append(device.getName())
                            .append("\n");

                    if (device.getBrand() != null) {

                        context.append("  Thương hiệu: ")
                                .append(device.getBrand().getName())
                                .append("\n");
                    }
                }

                // SERVICE
                else if (item.getService() != null) {

                    context.append("  Loại: SERVICE\n");

                    /*
                     * Tạm thời chưa đọc field của Service
                     * vì chưa cần cho Device Purchase Tool.
                     */
                }

                context.append("  Số lượng: ")
                        .append(item.getQuantity())
                        .append("\n");

                context.append("  Đơn giá: ")
                        .append(item.getUnitPrice())
                        .append(" VND\n");

                if (item.getDiscountPrice() != null) {

                    context.append("  Giá sau giảm: ")
                            .append(item.getDiscountPrice())
                            .append(" VND\n");
                }

                context.append("  Thành tiền: ")
                        .append(item.getTotalPrice())
                        .append(" VND\n");
            }
        }

        return context.toString();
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
            String message,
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

        String context = buildOrderContext(orders);

        String prompt = """
                                Bạn là Carevia AI Assistant.

                                Người dùng đang hỏi về đơn hàng của CHÍNH tài khoản
                                đang đăng nhập.

                                CÂU HỎI:
                                %s

                                DỮ LIỆU ĐƠN HÀNG TỪ CAREVIA:
                                %s

                               QUY TẮC:
                - Chỉ sử dụng dữ liệu đơn hàng được cung cấp.
                - Không tự tạo mã đơn hàng.
                - Không tự tạo tên thiết bị.
                - Không tự tạo thương hiệu.
                - Không tự tạo số lượng.
                - Không tự tạo giá.
                - Không tự tạo trạng thái.
                - Không tự tạo phương thức thanh toán.
                - Nếu người dùng hỏi đã mua thiết bị nào, chỉ liệt kê ITEM có Loại = DEVICE.
                - Phân biệt đơn giá, giá sau giảm và thành tiền.
                - createdAt chỉ là ngày tạo đơn, không phải ngày thanh toán,
                  ngày giao hàng hoặc ngày hoàn thành.
                - Không suy đoán thời gian giao hàng.
                - Trả lời trực tiếp câu hỏi.
                - Trả lời bằng tiếng Việt tự nhiên.
                                """
                .formatted(message, context);

        return geminiService.ask(prompt);
    }

    public String chat(
            String message,
            String email) {

        /*
         * Trường hợp người dùng đang nói về
         * profile của chính mình.
         */
        if (isPersonalSkinRequest(message)) {

            return answerFromUserProfile(
                    message,
                    email);
        }

        Account account = accountRepository
                .findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản."));

        // =========================
        // ORDER TOOL
        // =========================

        OrderIntent orderIntent = orderQueryParser.parse(message);

        if (orderIntent != OrderIntent.NONE) {

            return answerOrderQuestion(
                    message,
                    account.getId(),
                    orderIntent);
        }

        /*
         * Device Search Tool hiện tại.
         */
        DeviceSearchCriteria criteria = deviceQueryParser.parse(message);

        if (isDeviceSearch(criteria, message)) {

            List<Device> devices = deviceSearchService.search(criteria);

            return answerWithDevices(
                    message,
                    criteria,
                    devices);
        }

        /*
         * General AI
         */
        return geminiService.ask(message);
    }

    private boolean isPersonalSkinRequest(String message) {

        if (message == null || message.isBlank()) {
            return false;
        }

        String text = message.toLowerCase();

        return text.contains("da của tôi")
                || text.contains("tình trạng da của tôi")
                || text.contains("hồ sơ da của tôi")
                || text.contains("loại da của tôi")
                || text.contains("dựa trên hồ sơ của tôi");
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

        if (criteria.getSkinType() != null
                || criteria.getSkinConcern() != null
                || criteria.getMaxPrice() != null
                || criteria.getMinPrice() != null
                || criteria.getBrand() != null
                || criteria.getSort() != null) {

            return true;
        }

        if (message == null) {
            return false;
        }

        String text = message.toLowerCase();

        return text.contains("thiết bị")
                || text.contains("máy chăm sóc")
                || text.contains("sản phẩm");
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
}