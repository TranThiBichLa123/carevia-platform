package com.carevia.payment.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.carevia.payment.service.PayPalService;
import com.carevia.payment.service.ZaloPayService;
import com.carevia.shared.annotation.Authenticated;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.SecurityUtils;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Tag(name = "Payments", description = "Payment APIs")
public class PaymentController {

    private final ZaloPayService zaloPayService;
    private final PayPalService payPalService;

    /**
     * Create a ZaloPay payment order for an existing order.
     * Expects JSON body: { "orderId": 123, "redirectUrl": "http://..." }
     */
    @PostMapping("/zalopay/create")
    @Authenticated
    @Operation(summary = "Create ZaloPay payment URL for an order")
    public ResponseEntity<?> createZaloPayOrder(@RequestBody Map<String, Object> request) {
        Long orderId = Long.parseLong(request.get("orderId").toString());
        String redirectUrl = request.containsKey("redirectUrl") ? (String) request.get("redirectUrl") : null;

        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));

        try {
            Map<String, Object> result = zaloPayService.createZaloPayOrder(orderId, accountId, redirectUrl);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            return ResponseEntity.badRequest().body(Map.of("message", msg));
        }
    }

    /**
     * ZaloPay server-to-server callback.
     * Called by ZaloPay when a payment is completed.
     * Must be publicly accessible (no JWT required).
     */
    @PostMapping("/zalopay/callback")
    @Operation(summary = "ZaloPay payment callback (webhook)")
    public ResponseEntity<?> zaloPayCallback(@RequestBody Map<String, Object> callbackData) {
        Map<String, Object> result = zaloPayService.handleCallback(callbackData);
        return ResponseEntity.ok(result);
    }

    /**
     * Verify ZaloPay payment status by querying ZaloPay API directly.
     * Used as fallback when server-to-server callback cannot reach the server (e.g. localhost dev).
     */
    @GetMapping("/zalopay/verify/{orderId}")
    @Authenticated
    @Operation(summary = "Verify ZaloPay payment status for an order")
    public ResponseEntity<?> verifyZaloPayPayment(@PathVariable Long orderId) {
        try {
            Map<String, Object> result = zaloPayService.verifyAndConfirmPayment(orderId);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            return ResponseEntity.badRequest().body(Map.of("message", msg));
        }
    }

    // ----------------------------------------------------------------
    // PayPal Sandbox APIs (supports real refund API)
    // ----------------------------------------------------------------

    @GetMapping("/paypal/config")
    @Operation(summary = "Get PayPal Sandbox public config (configured flag and exchange rate)")
    public ResponseEntity<?> getPayPalConfig() {
        return ResponseEntity.ok(Map.of(
                "configured", payPalService.isConfigured(),
                "vndToUsdRate", payPalService.getEffectiveRate()
        ));
    }

    @PostMapping("/paypal/create")
    @Authenticated
    @Operation(summary = "Create PayPal Sandbox order and return approval URL")
    public ResponseEntity<?> createPayPalOrder(@RequestBody Map<String, Object> request) {
        Long orderId = Long.parseLong(request.get("orderId").toString());
        String returnUrl = request.containsKey("returnUrl") ? (String) request.get("returnUrl") : null;
        String cancelUrl = request.containsKey("cancelUrl") ? (String) request.get("cancelUrl") : null;

        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));

        try {
            Map<String, Object> result = payPalService.createPayPalOrder(orderId, accountId, returnUrl, cancelUrl);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            return ResponseEntity.badRequest().body(Map.of("message", msg));
        }
    }

    @PostMapping("/paypal/capture")
    @Authenticated
    @Operation(summary = "Capture approved PayPal Sandbox order and confirm payment")
    public ResponseEntity<?> capturePayPalOrder(@RequestBody Map<String, Object> request) {
        Long orderId = Long.parseLong(request.get("orderId").toString());
        String paypalOrderId = request.containsKey("paypalOrderId") ? (String) request.get("paypalOrderId") : null;

        try {
            Map<String, Object> result = payPalService.capturePayPalOrder(orderId, paypalOrderId);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            return ResponseEntity.badRequest().body(Map.of("message", msg));
        }
    }
}
