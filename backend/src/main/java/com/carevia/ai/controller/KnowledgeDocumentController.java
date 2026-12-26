package com.carevia.ai.controller;

import com.carevia.ai.dto.CreateKnowledgeDocumentRequest;
import com.carevia.ai.dto.KnowledgeChunkResponse;
import com.carevia.ai.dto.KnowledgeDocumentResponse;
import com.carevia.ai.dto.UpdateKnowledgeDocumentRequest;
import com.carevia.ai.service.KnowledgeDocumentService;
import com.carevia.shared.annotation.AdminOnly;
import com.carevia.shared.annotation.StaffOrAdmin;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import com.carevia.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai/knowledge-documents")
@RequiredArgsConstructor
@Tag(name = "AI Knowledge Base (RAG)", description = "Quản lý tài liệu tri thức, phân đoạn (chunking) và embedding cho chatbot RAG")
public class KnowledgeDocumentController {

    private final KnowledgeDocumentService knowledgeDocumentService;

    @GetMapping
    @StaffOrAdmin
    @Operation(summary = "Danh sách tài liệu tri thức RAG")
    public ResponseEntity<ApiResponse<List<KnowledgeDocumentResponse>>> listDocuments(
            @RequestParam(required = false) KnowledgeDocumentStatus status,
            @RequestParam(required = false) KnowledgeDocumentType type,
            @RequestParam(required = false) String keyword
    ) {
        List<KnowledgeDocumentResponse> data = knowledgeDocumentService.listDocuments(status, type, keyword);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/{id}")
    @StaffOrAdmin
    @Operation(summary = "Chi tiết một tài liệu tri thức RAG")
    public ResponseEntity<ApiResponse<KnowledgeDocumentResponse>> getDocument(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.getDocument(id)));
    }

    @GetMapping("/{id}/chunks")
    @StaffOrAdmin
    @Operation(summary = "Xem danh sách đoạn (chunks) đã phân tách của tài liệu")
    public ResponseEntity<ApiResponse<List<KnowledgeChunkResponse>>> getDocumentChunks(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.getDocumentChunks(id)));
    }

    @PostMapping
    @StaffOrAdmin
    @Operation(summary = "Tạo mới tài liệu tri thức và tự động chunk/embedding")
    public ResponseEntity<ApiResponse<KnowledgeDocumentResponse>> createDocument(
            @Valid @RequestBody CreateKnowledgeDocumentRequest request
    ) {
        KnowledgeDocumentResponse created = knowledgeDocumentService.createDocument(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(created));
    }

    @PutMapping("/{id}")
    @StaffOrAdmin
    @Operation(summary = "Cập nhật tài liệu tri thức và tự động re-index chunks")
    public ResponseEntity<ApiResponse<KnowledgeDocumentResponse>> updateDocument(
            @PathVariable Long id,
            @Valid @RequestBody UpdateKnowledgeDocumentRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.updateDocument(id, request)));
    }

    @PatchMapping("/{id}/publish")
    @StaffOrAdmin
    @Operation(summary = "Phát hành (PUBLISHED) tài liệu tri thức và đồng bộ index")
    public ResponseEntity<ApiResponse<KnowledgeDocumentResponse>> publishDocument(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.publishDocument(id)));
    }

    @PatchMapping("/{id}/archive")
    @StaffOrAdmin
    @Operation(summary = "Lưu trữ (ARCHIVED) tài liệu tri thức")
    public ResponseEntity<ApiResponse<KnowledgeDocumentResponse>> archiveDocument(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.archiveDocument(id)));
    }

    @PostMapping("/{id}/reindex")
    @StaffOrAdmin
    @Operation(summary = "Phân đoạn và tạo lại embedding cho một tài liệu")
    public ResponseEntity<ApiResponse<KnowledgeDocumentResponse>> reindexDocument(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.reindexDocument(id)));
    }

    @PostMapping("/reindex-all")
    @AdminOnly
    @Operation(summary = "Re-index toàn bộ tài liệu đang PUBLISHED (Admin)")
    public ResponseEntity<ApiResponse<Map<String, Object>>> reindexAllPublished() {
        return ResponseEntity.ok(ApiResponse.success(knowledgeDocumentService.reindexAllPublished()));
    }

    @DeleteMapping("/{id}")
    @StaffOrAdmin
    @Operation(summary = "Xóa tài liệu tri thức và toàn bộ chunks liên quan")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(@PathVariable Long id) {
        knowledgeDocumentService.deleteDocument(id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
