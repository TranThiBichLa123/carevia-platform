package com.carevia.controller.order;

import com.carevia.core.domain.Account;
import com.carevia.core.repository.AccountRepository;
import com.carevia.service.RefundService;
import com.carevia.shared.annotation.AdminOnly;
import com.carevia.shared.annotation.Authenticated;
import com.carevia.shared.annotation.StaffOrAdmin;
import com.carevia.shared.dto.request.refund.CreateReturnRequest;
import com.carevia.shared.dto.request.refund.ExecuteRefundRequest;
import com.carevia.shared.dto.request.refund.ReviewRefundRequest;
import com.carevia.shared.dto.request.refund.UpdateRefundBankInfoRequest;
import com.carevia.shared.dto.request.refund.UpdateReturnProgressRequest;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/refunds")
@Tag(name = "Refunds", description = "Refund and return management APIs (UC06–UC13)")
public class RefundController {

    private final RefundService refundService;
    private final AccountRepository accountRepository;

    public RefundController(RefundService refundService, AccountRepository accountRepository) {
        this.refundService = refundService;
        this.accountRepository = accountRepository;
    }

    // ---- Client & Shared Endpoints (UC06, UC07) ----

    @GetMapping("/my")
    @Authenticated
    @Operation(summary = "Get current user's refund list")
    public ResponseEntity<?> getMyRefunds() {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return ResponseEntity.ok(refundService.getUserRefunds(accountId));
    }

    @GetMapping("/{id}")
    @Authenticated
    @Operation(summary = "UC07: Get refund/return detail with evidences and timeline")
    public ResponseEntity<?> getRefundDetail(@PathVariable Long id) {
        return ResponseEntity.ok(refundService.getRefundDetail(id));
    }

    @GetMapping("/order/{orderId}")
    @Authenticated
    @Operation(summary = "Get refunds for a specific order")
    public ResponseEntity<?> getRefundsByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(refundService.getRefundsByOrder(orderId));
    }

    @GetMapping("/booking/{bookingId}")
    @Authenticated
    @Operation(summary = "Get refunds for a specific booking")
    public ResponseEntity<?> getRefundsByBooking(@PathVariable Long bookingId) {
        return ResponseEntity.ok(refundService.getRefundsByBooking(bookingId));
    }

    @PostMapping(value = "/evidence/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Authenticated
    @Operation(summary = "UC06: Upload return evidence image (draft or supplement existing refund)")
    public ResponseEntity<?> uploadEvidence(@RequestParam("file") MultipartFile file,
                                            @RequestParam(value = "refundId", required = false) Long refundId) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return ResponseEntity.ok(refundService.uploadEvidence(file, refundId, accountId));
    }

    @DeleteMapping("/evidence/{evidenceId}")
    @Authenticated
    @Operation(summary = "UC06: Delete an uploaded draft or pending refund evidence")
    public ResponseEntity<?> deleteEvidence(@PathVariable Long evidenceId) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        refundService.deleteEvidence(evidenceId, accountId);
        return ResponseEntity.ok(Map.of("deleted", true, "evidenceId", evidenceId));
    }

    @PostMapping("/order/{orderId}/return")
    @Authenticated
    @Operation(summary = "Request a return for a completed order (supports JSON body with evidenceIds or query param reason)")
    public ResponseEntity<?> requestReturn(@PathVariable Long orderId,
                                           @RequestParam(required = false, defaultValue = "") String reason,
                                           @RequestBody(required = false) CreateReturnRequest body) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        String effectiveReason = (body != null && body.getReason() != null && !body.getReason().isBlank())
                ? body.getReason()
                : reason;
        return ResponseEntity.ok(refundService.requestOrderReturn(
                orderId,
                accountId,
                effectiveReason,
                body != null ? body.getEvidenceIds() : null,
                body != null ? body.getRequestedAmount() : null,
                body != null ? body.getBankName() : null,
                body != null ? body.getBankAccountNumber() : null,
                body != null ? body.getBankAccountHolder() : null
        ));
    }

    @PutMapping("/{id}/bank-info")
    @Authenticated
    @Operation(summary = "Update bank account information for manual refund payout")
    public ResponseEntity<?> updateBankInfo(@PathVariable Long id,
                                            @RequestBody UpdateRefundBankInfoRequest request) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return ResponseEntity.ok(refundService.updateRefundBankInfo(id, accountId, request));
    }

    @PutMapping("/{id}/cancel")
    @Authenticated
    @Operation(summary = "Cancel own refund request while still REQUESTED")
    public ResponseEntity<?> cancelMyRefund(@PathVariable Long id) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return ResponseEntity.ok(refundService.cancelRefundByUser(id, accountId));
    }

    // ---- Staff & Admin Endpoints (UC10, UC11, UC12, UC13) ----

    @GetMapping("/staff")
    @StaffOrAdmin
    @Operation(summary = "Get refunds scoped to staff brand")
    public ResponseEntity<?> getStaffRefunds() {
        return ResponseEntity.ok(refundService.getStaffRefunds());
    }

    @GetMapping
    @AdminOnly
    @Operation(summary = "Get all refunds (admin)")
    public ResponseEntity<?> getAllRefunds() {
        return ResponseEntity.ok(refundService.getAllRefunds());
    }

    @PutMapping("/{id}/review")
    @StaffOrAdmin
    @Operation(summary = "UC10: Review refund/return request (APPROVE | REQUEST_MORE_INFO | REJECT)")
    public ResponseEntity<?> reviewRefund(@PathVariable Long id,
                                          @RequestBody ReviewRefundRequest request) {
        Account actor = getCurrentAccount();
        return ResponseEntity.ok(refundService.reviewRefund(id, request, actor));
    }

    @PutMapping("/{id}/progress")
    @StaffOrAdmin
    @Operation(summary = "UC11: Update return progress step (forward-only)")
    public ResponseEntity<?> updateReturnProgress(@PathVariable Long id,
                                                  @RequestBody UpdateReturnProgressRequest request) {
        Account actor = getCurrentAccount();
        return ResponseEntity.ok(refundService.updateReturnProgress(id, request, actor));
    }

    @PostMapping("/{id}/execute")
    @AdminOnly
    @Operation(summary = "UC12: Execute refund via ZaloPay /v2/refund or manual settlement")
    public ResponseEntity<?> executeRefund(@PathVariable Long id,
                                           @RequestBody(required = false) ExecuteRefundRequest request) {
        Account admin = getCurrentAccount();
        return ResponseEntity.ok(refundService.executeRefund(id, request, admin));
    }

    @PostMapping("/{id}/query-status")
    @AdminOnly
    @Operation(summary = "UC13: Query ZaloPay /v2/query_refund and reconcile PROCESSING refund")
    public ResponseEntity<?> queryRefundStatus(@PathVariable Long id) {
        Account admin = getCurrentAccount();
        return ResponseEntity.ok(refundService.queryAndReconcileRefund(id, admin));
    }

    // ---- Legacy compatibility endpoints ----

    @PutMapping("/{id}/approve")
    @StaffOrAdmin
    @Operation(summary = "Approve a refund (staff or admin)")
    public ResponseEntity<?> approveRefund(@PathVariable Long id) {
        Account actor = getCurrentAccount();
        return ResponseEntity.ok(refundService.approveRefund(id, actor));
    }

    @PutMapping("/{id}/success")
    @AdminOnly
    @Operation(summary = "Mark refund as successfully processed (admin)")
    public ResponseEntity<?> markSuccess(@PathVariable Long id) {
        Account admin = getCurrentAccount();
        return ResponseEntity.ok(refundService.markRefundSuccess(id, admin));
    }

    @PutMapping("/{id}/failed")
    @StaffOrAdmin
    @Operation(summary = "Mark refund as failed/rejected (staff or admin)")
    public ResponseEntity<?> markFailed(@PathVariable Long id,
                                        @RequestParam(required = false, defaultValue = "") String reason) {
        Account actor = getCurrentAccount();
        return ResponseEntity.ok(refundService.markRefundFailed(id, reason, actor));
    }

    private Account getCurrentAccount() {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return accountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
    }
}
