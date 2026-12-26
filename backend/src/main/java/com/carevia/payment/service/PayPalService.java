package com.carevia.payment.service;

import com.carevia.config.gateway.PayPalConfig;
import com.carevia.order.entity.Order;
import com.carevia.payment.entity.PaymentTransaction;
import com.carevia.order.repository.OrderRepository;
import com.carevia.payment.repository.PaymentTransactionRepository;
import com.carevia.shared.constant.OrderStatus;
import com.carevia.shared.constant.PaymentMethod;
import com.carevia.shared.exception.InvalidRequestException;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import com.carevia.order.service.OrderService;

@Service
@RequiredArgsConstructor
@Slf4j
public class PayPalService {

    private final PayPalConfig config;
    private final OrderRepository orderRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final OrderService orderService;
    private final ObjectMapper objectMapper;

    public record PayPalRefundResult(
            boolean success,
            boolean pending,
            String refundId,
            String status,
            String message,
            String rawResponse
    ) {}

    public boolean isConfigured() {
        return config.getClientId() != null && !config.getClientId().isBlank()
                && config.getClientSecret() != null && !config.getClientSecret().isBlank();
    }

    public BigDecimal getEffectiveRate() {
        BigDecimal rate = config.getVndToUsdRate();
        return (rate != null && rate.compareTo(BigDecimal.ZERO) > 0)
                ? rate
                : BigDecimal.valueOf(25000);
    }

    public BigDecimal convertVndToUsd(BigDecimal vndAmount) {
        if (vndAmount == null || vndAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return new BigDecimal("0.01");
        }
        BigDecimal usd = vndAmount.divide(getEffectiveRate(), 2, RoundingMode.HALF_UP);
        return usd.compareTo(new BigDecimal("0.01")) < 0 ? new BigDecimal("0.01") : usd;
    }

    private String getEffectiveBaseUrl() {
        String base = config.getBaseUrl();
        if (base == null || base.isBlank()) {
            return "https://api-m.sandbox.paypal.com";
        }
        return base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
    }

    private String getAccessToken() {
        if (!isConfigured()) {
            throw new InvalidRequestException("Chưa cấu hình PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET trong backend/.env");
        }
        String url = getEffectiveBaseUrl() + "/v1/oauth2/token";
        String credentials = config.getClientId().trim() + ":" + config.getClientSecret().trim();
        String basicAuth = Base64.getEncoder().encodeToString(credentials.getBytes(StandardCharsets.UTF_8));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.set(HttpHeaders.AUTHORIZATION, "Basic " + basicAuth);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "client_credentials");

        RestTemplate restTemplate = new RestTemplate();
        try {
            @SuppressWarnings("unchecked")
            ResponseEntity<Map<String, Object>> response =
                    (ResponseEntity<Map<String, Object>>) (ResponseEntity<?>) restTemplate.postForEntity(
                            url, new HttpEntity<>(body, headers), Map.class);
            Map<String, Object> resBody = response.getBody();
            if (resBody == null || resBody.get("access_token") == null) {
                throw new InvalidRequestException("PayPal không trả về access_token");
            }
            return resBody.get("access_token").toString();
        } catch (HttpClientErrorException e) {
            log.error("PayPal OAuth error {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new InvalidRequestException("Xác thực PayPal thất bại (" + e.getStatusCode().value() + "). Vui lòng kiểm tra PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET.");
        }
    }

    @Transactional
    public Map<String, Object> createPayPalOrder(Long orderId, Long accountId, String returnUrl, String cancelUrl) throws Exception {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderId));
        if (!order.getAccount().getId().equals(accountId)) {
            throw new InvalidRequestException("Bạn không có quyền thanh toán đơn hàng này");
        }
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new InvalidRequestException("Đơn hàng không ở trạng thái chờ thanh toán");
        }
        if (order.getCreatedAt() != null
                && Duration.between(order.getCreatedAt(), Instant.now()).toHours() >= OrderService.PAYMENT_TIMEOUT_HOURS) {
            throw new InvalidRequestException("Đơn hàng đã quá thời hạn thanh toán 24 giờ");
        }
        if (order.getTotalAmount() == null || order.getTotalAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidRequestException("Số tiền đơn hàng không hợp lệ");
        }

        String accessToken = getAccessToken();
        BigDecimal rate = getEffectiveRate();
        BigDecimal usdAmount = convertVndToUsd(order.getTotalAmount());
        String usdValue = usdAmount.toPlainString();

        String finalReturnUrl = (returnUrl != null && !returnUrl.isBlank())
                ? returnUrl
                : "http://localhost:3000/client/success?orderId=" + orderId + "&provider=paypal";
        String finalCancelUrl = (cancelUrl != null && !cancelUrl.isBlank())
                ? cancelUrl
                : "http://localhost:3000/client/user/checkout?orderId=" + orderId + "&paypalCancelled=true";

        Map<String, Object> amountObj = new LinkedHashMap<>();
        amountObj.put("currency_code", "USD");
        amountObj.put("value", usdValue);

        Map<String, Object> purchaseUnit = new LinkedHashMap<>();
        purchaseUnit.put("reference_id", order.getOrderCode());
        purchaseUnit.put("description", sanitizeAscii("Carevia - Don hang #" + order.getOrderCode(), 120));
        purchaseUnit.put("amount", amountObj);

        Map<String, Object> appContext = new LinkedHashMap<>();
        appContext.put("brand_name", "Carevia Platform");
        appContext.put("user_action", "PAY_NOW");
        appContext.put("return_url", finalReturnUrl);
        appContext.put("cancel_url", finalCancelUrl);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("intent", "CAPTURE");
        payload.put("purchase_units", List.of(purchaseUnit));
        payload.put("application_context", appContext);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.setBearerAuth(accessToken);

        String url = getEffectiveBaseUrl() + "/v2/checkout/orders";
        log.info("Creating PayPal order for orderId={}, usdAmount={}", orderId, usdValue);

        RestTemplate restTemplate = new RestTemplate();
        ResponseEntity<String> response;
        try {
            response = restTemplate.postForEntity(url, new HttpEntity<>(payload, headers), String.class);
        } catch (HttpClientErrorException e) {
            log.error("PayPal create order HTTP {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new InvalidRequestException("PayPal từ chối tạo đơn: " + extractPayPalErrorMessage(e.getResponseBodyAsString()));
        }

        JsonNode root = objectMapper.readTree(response.getBody());
        String paypalOrderId = root.path("id").asText(null);
        String approvalUrl = null;
        for (JsonNode link : root.path("links")) {
            if ("approve".equalsIgnoreCase(link.path("rel").asText())) {
                approvalUrl = link.path("href").asText(null);
                break;
            }
        }
        if (paypalOrderId == null || approvalUrl == null) {
            throw new InvalidRequestException("PayPal không trả về đường dẫn xác nhận thanh toán");
        }

        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("paypal_order_id", paypalOrderId);
        meta.put("usd_amount", usdValue);
        meta.put("vnd_to_usd_rate", rate.toPlainString());

        PaymentTransaction tx = PaymentTransaction.builder()
                .order(order)
                .externalTransactionId(paypalOrderId)
                .amount(order.getTotalAmount())
                .currency("VND")
                .paymentMethod(PaymentMethod.E_WALLET)
                .providerResponse(objectMapper.writeValueAsString(meta))
                .build();
        paymentTransactionRepository.save(tx);

        order.setPaymentMethod("PAYPAL");
        order.setPaymentTransactionId(paypalOrderId);
        orderRepository.save(order);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("approvalUrl", approvalUrl);
        result.put("paypalOrderId", paypalOrderId);
        result.put("usdAmount", usdValue);
        result.put("vndToUsdRate", rate);
        return result;
    }

    @Transactional
    public Map<String, Object> capturePayPalOrder(Long orderId, String paypalOrderId) throws Exception {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderId));

        if (order.getStatus() == OrderStatus.PAID || order.getStatus() == OrderStatus.PROCESSING
                || order.getStatus() == OrderStatus.SHIPPING || order.getStatus() == OrderStatus.COMPLETED) {
            return Map.of("status", "PAID", "message", "Order already paid");
        }

        String effectiveOrderId = (paypalOrderId != null && !paypalOrderId.isBlank())
                ? paypalOrderId.trim()
                : order.getPaymentTransactionId();
        if (effectiveOrderId == null || effectiveOrderId.isBlank()) {
            throw new InvalidRequestException("Không tìm thấy mã giao dịch PayPal");
        }

        PaymentTransaction tx = paymentTransactionRepository
                .findByExternalTransactionId(effectiveOrderId)
                .or(() -> paymentTransactionRepository.findTopByOrderIdOrderByTransactionAtDesc(orderId))
                .orElse(null);

        String accessToken = getAccessToken();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.setBearerAuth(accessToken);

        String url = getEffectiveBaseUrl() + "/v2/checkout/orders/" + effectiveOrderId + "/capture";
        log.info("Capturing PayPal order {} for orderId={}", effectiveOrderId, orderId);

        RestTemplate restTemplate = new RestTemplate();
        ResponseEntity<String> response;
        try {
            response = restTemplate.postForEntity(url, new HttpEntity<>("{}", headers), String.class);
        } catch (HttpClientErrorException e) {
            log.error("PayPal capture error {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new InvalidRequestException("PayPal xác nhận thanh toán thất bại: " + extractPayPalErrorMessage(e.getResponseBodyAsString()));
        }

        String rawBody = response.getBody();
        JsonNode root = objectMapper.readTree(rawBody);
        String status = root.path("status").asText("");
        if (!"COMPLETED".equalsIgnoreCase(status)) {
            return Map.of("status", status.isBlank() ? "FAILED" : status, "message", "Thanh toán PayPal chưa hoàn tất: " + status);
        }

        JsonNode captureNode = root.path("purchase_units").path(0).path("payments").path("captures").path(0);
        String captureId = captureNode.path("id").asText(effectiveOrderId);
        String capturedUsd = captureNode.path("amount").path("value").asText("");

        if (tx != null) {
            Map<String, Object> stored = new LinkedHashMap<>();
            stored.put("capture_id", captureId);
            stored.put("paypal_order_id", effectiveOrderId);
            stored.put("usd_amount", capturedUsd);
            stored.put("raw", root);
            tx.markSuccess();
            tx.saveProviderResponse(objectMapper.writeValueAsString(stored));
            paymentTransactionRepository.save(tx);
        }

        orderService.confirmOnlinePayment(orderId, "PAYPAL", captureId);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("status", "PAID");
        result.put("captureId", captureId);
        result.put("paypalOrderId", effectiveOrderId);
        result.put("usdAmount", capturedUsd);
        return result;
    }

    public PayPalRefundResult refundCapture(String captureId,
                                            BigDecimal refundVndAmount,
                                            BigDecimal orderTotalVnd,
                                            String capturedUsdStr,
                                            String note) {
        if (captureId == null || captureId.isBlank()) {
            return new PayPalRefundResult(false, false, null, "INVALID", "Thiếu mã capture PayPal", null);
        }

        try {
            String accessToken = getAccessToken();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setAccept(List.of(MediaType.APPLICATION_JSON));
            headers.setBearerAuth(accessToken);

            Map<String, Object> payload = new LinkedHashMap<>();
            if (note != null && !note.isBlank()) {
                payload.put("note_to_payer", sanitizeAscii(note, 255));
            }

            boolean isFullRefund = orderTotalVnd == null
                    || orderTotalVnd.compareTo(BigDecimal.ZERO) <= 0
                    || refundVndAmount == null
                    || refundVndAmount.compareTo(orderTotalVnd) >= 0;

            if (!isFullRefund) {
                BigDecimal usdRefund;
                if (capturedUsdStr != null && !capturedUsdStr.isBlank()) {
                    try {
                        BigDecimal capturedUsd = new BigDecimal(capturedUsdStr.trim());
                        usdRefund = capturedUsd.multiply(refundVndAmount)
                                .divide(orderTotalVnd, 2, RoundingMode.HALF_UP);
                        if (usdRefund.compareTo(capturedUsd) > 0) {
                            usdRefund = capturedUsd;
                        }
                    } catch (NumberFormatException ex) {
                        usdRefund = convertVndToUsd(refundVndAmount);
                    }
                } else {
                    usdRefund = convertVndToUsd(refundVndAmount);
                }
                if (usdRefund.compareTo(new BigDecimal("0.01")) < 0) {
                    usdRefund = new BigDecimal("0.01");
                }
                Map<String, Object> amountObj = new LinkedHashMap<>();
                amountObj.put("currency_code", "USD");
                amountObj.put("value", usdRefund.toPlainString());
                payload.put("amount", amountObj);
            }

            String url = getEffectiveBaseUrl() + "/v2/payments/captures/" + captureId + "/refund";
            log.info("Calling PayPal refund API: POST {} (fullRefund={})", url, isFullRefund);

            RestTemplate restTemplate = new RestTemplate();
            ResponseEntity<String> response =
                    restTemplate.postForEntity(url, new HttpEntity<>(payload, headers), String.class);

            String rawBody = response.getBody();
            JsonNode root = objectMapper.readTree(rawBody);
            String refundId = root.path("id").asText(null);
            String status = root.path("status").asText("").toUpperCase(Locale.ROOT);
            log.info("PayPal refund response: id={}, status={}", refundId, status);

            if ("COMPLETED".equals(status)) {
                return new PayPalRefundResult(true, false, refundId, status, "Hoàn tiền PayPal thành công", rawBody);
            }
            if ("PENDING".equals(status)) {
                return new PayPalRefundResult(false, true, refundId, status, "PayPal đang xử lý hoàn tiền (PENDING)", rawBody);
            }
            return new PayPalRefundResult(false, false, refundId, status, "PayPal trả trạng thái: " + status, rawBody);
        } catch (HttpClientErrorException e) {
            log.error("PayPal refund HTTP {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
            return new PayPalRefundResult(
                    false,
                    false,
                    null,
                    "HTTP_" + e.getStatusCode().value(),
                    extractPayPalErrorMessage(e.getResponseBodyAsString()),
                    e.getResponseBodyAsString()
            );
        } catch (Exception e) {
            log.error("PayPal refund API error for captureId={}: {}", captureId, e.getMessage());
            return new PayPalRefundResult(
                    false,
                    true,
                    null,
                    "ERROR",
                    "Lỗi kết nối PayPal, cần đối soát lại: " + e.getMessage(),
                    null
            );
        }
    }

    public PayPalRefundResult getRefundStatus(String paypalRefundId) {
        if (paypalRefundId == null || paypalRefundId.isBlank()) {
            return new PayPalRefundResult(false, false, null, "INVALID", "Thiếu mã hoàn tiền PayPal", null);
        }
        try {
            String accessToken = getAccessToken();
            HttpHeaders headers = new HttpHeaders();
            headers.setAccept(List.of(MediaType.APPLICATION_JSON));
            headers.setBearerAuth(accessToken);

            String url = getEffectiveBaseUrl() + "/v2/payments/refunds/" + paypalRefundId;
            RestTemplate restTemplate = new RestTemplate();
            ResponseEntity<String> response =
                    restTemplate.exchange(url, HttpMethod.GET, new HttpEntity<>(headers), String.class);

            String rawBody = response.getBody();
            JsonNode root = objectMapper.readTree(rawBody);
            String refundId = root.path("id").asText(paypalRefundId);
            String status = root.path("status").asText("").toUpperCase(Locale.ROOT);

            if ("COMPLETED".equals(status)) {
                return new PayPalRefundResult(true, false, refundId, status, "PayPal xác nhận hoàn tiền thành công", rawBody);
            }
            if ("PENDING".equals(status)) {
                return new PayPalRefundResult(false, true, refundId, status, "PayPal vẫn đang xử lý giao dịch hoàn tiền", rawBody);
            }
            return new PayPalRefundResult(false, false, refundId, status, "Trạng thái hoàn tiền PayPal: " + status, rawBody);
        } catch (HttpClientErrorException e) {
            log.error("PayPal query refund HTTP {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
            return new PayPalRefundResult(
                    false,
                    false,
                    paypalRefundId,
                    "HTTP_" + e.getStatusCode().value(),
                    extractPayPalErrorMessage(e.getResponseBodyAsString()),
                    e.getResponseBodyAsString()
            );
        } catch (Exception e) {
            log.error("PayPal query refund error for {}: {}", paypalRefundId, e.getMessage());
            return new PayPalRefundResult(
                    false,
                    true,
                    paypalRefundId,
                    "ERROR",
                    "Lỗi kết nối khi đối soát PayPal: " + e.getMessage(),
                    null
            );
        }
    }

    private String sanitizeAscii(String text, int maxLen) {
        if (text == null || text.isBlank()) {
            return "Carevia refund";
        }
        String replaced = text.replace('đ', 'd').replace('Đ', 'D');
        String normalized = Normalizer.normalize(replaced, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        String ascii = normalized.replaceAll("[^\\x20-\\x7E]", "").trim();
        if (ascii.isBlank()) {
            return "Carevia refund";
        }
        return ascii.substring(0, Math.min(ascii.length(), maxLen));
    }

    private String extractPayPalErrorMessage(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return "PayPal trả phản hồi rỗng";
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            String msg = root.path("message").asText("");
            JsonNode details = root.path("details");
            if (details.isArray() && !details.isEmpty()) {
                String desc = details.get(0).path("description").asText("");
                String issue = details.get(0).path("issue").asText("");
                if (!desc.isBlank()) {
                    return msg + " [" + (issue.isBlank() ? "" : issue + ": ") + desc + "]";
                }
            }
            return msg.isBlank() ? responseBody : msg;
        } catch (Exception ignored) {
            return responseBody;
        }
    }
}
