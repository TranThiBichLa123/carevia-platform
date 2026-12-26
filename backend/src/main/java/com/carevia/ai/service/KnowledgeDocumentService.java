package com.carevia.ai.service;

import com.carevia.ai.dto.CreateKnowledgeDocumentRequest;
import com.carevia.ai.dto.KnowledgeChunkResponse;
import com.carevia.ai.dto.KnowledgeDocumentResponse;
import com.carevia.ai.dto.UpdateKnowledgeDocumentRequest;
import com.carevia.ai.entity.KnowledgeChunk;
import com.carevia.ai.entity.KnowledgeDocument;
import com.carevia.ai.repository.KnowledgeChunkRepository;
import com.carevia.ai.repository.KnowledgeDocumentRepository;
import com.carevia.device.entity.Brand;
import com.carevia.device.repository.BrandRepository;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import com.carevia.shared.exception.InvalidRequestException;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.user.service.StaffBrandAccessService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class KnowledgeDocumentService {

    private final KnowledgeDocumentRepository knowledgeDocumentRepository;
    private final KnowledgeChunkRepository knowledgeChunkRepository;
    private final BrandRepository brandRepository;
    private final StaffBrandAccessService staffBrandAccessService;
    private final TextChunkingService textChunkingService;
    private final GeminiEmbeddingService geminiEmbeddingService;

    @Transactional(readOnly = true)
    public List<KnowledgeDocumentResponse> listDocuments(
            KnowledgeDocumentStatus status,
            KnowledgeDocumentType type,
            String keyword
    ) {
        Long scopedBrandId = staffBrandAccessService.getScopedBrandIdOrNull();
        List<KnowledgeDocument> docs = scopedBrandId != null
                ? knowledgeDocumentRepository.findByBrand_Id(scopedBrandId)
                : knowledgeDocumentRepository.findAll();

        String normKeyword = keyword != null ? keyword.trim().toLowerCase() : "";

        return docs.stream()
                .filter(d -> status == null || d.getStatus() == status)
                .filter(d -> type == null || d.getDocumentType() == type)
                .filter(d -> normKeyword.isEmpty()
                        || (d.getTitle() != null && d.getTitle().toLowerCase().contains(normKeyword))
                        || (d.getDocumentCode() != null && d.getDocumentCode().toLowerCase().contains(normKeyword)))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public KnowledgeDocumentResponse getDocument(Long id) {
        KnowledgeDocument doc = requireAccessibleDocument(id);
        return toResponse(doc);
    }

    @Transactional(readOnly = true)
    public List<KnowledgeChunkResponse> getDocumentChunks(Long id) {
        KnowledgeDocument doc = requireAccessibleDocument(id);
        return knowledgeChunkRepository.findByDocument_IdOrderByChunkIndexAsc(doc.getId())
                .stream()
                .map(this::toChunkResponse)
                .toList();
    }

    @Transactional
    public KnowledgeDocumentResponse createDocument(CreateKnowledgeDocumentRequest request) {
        String code = request.getDocumentCode().trim();
        if (knowledgeDocumentRepository.existsByDocumentCode(code)) {
            throw new InvalidRequestException("Mã tài liệu đã tồn tại: " + code);
        }

        Brand brand = resolveBrandForWrite(request.getBrandId());
        String cleanedContent = textChunkingService.cleanText(request.getContent());
        if (cleanedContent.isBlank()) {
            throw new InvalidRequestException("Nội dung tài liệu sau khi làm sạch không được để trống");
        }

        KnowledgeDocument doc = KnowledgeDocument.builder()
                .documentCode(code)
                .title(request.getTitle().trim())
                .documentType(request.getDocumentType())
                .content(cleanedContent)
                .brand(brand)
                .sourceUrl(trimToNull(request.getSourceUrl()))
                .version(trimToNull(request.getVersion()))
                .status(request.getStatus() != null ? request.getStatus() : KnowledgeDocumentStatus.DRAFT)
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .build();

        KnowledgeDocument saved = knowledgeDocumentRepository.save(doc);
        indexDocument(saved);
        return toResponse(saved);
    }

    @Transactional
    public KnowledgeDocumentResponse updateDocument(Long id, UpdateKnowledgeDocumentRequest request) {
        KnowledgeDocument doc = requireAccessibleDocument(id);

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            doc.setTitle(request.getTitle().trim());
        }
        if (request.getDocumentType() != null) {
            doc.setDocumentType(request.getDocumentType());
        }
        if (request.getContent() != null) {
            String cleaned = textChunkingService.cleanText(request.getContent());
            if (cleaned.isBlank()) {
                throw new InvalidRequestException("Nội dung tài liệu sau khi làm sạch không được để trống");
            }
            doc.setContent(cleaned);
        }
        if (request.getBrandId() != null) {
            doc.setBrand(resolveBrandForWrite(request.getBrandId()));
        }
        if (request.getSourceUrl() != null) {
            doc.setSourceUrl(trimToNull(request.getSourceUrl()));
        }
        if (request.getVersion() != null) {
            doc.setVersion(trimToNull(request.getVersion()));
        }
        if (request.getStatus() != null) {
            doc.setStatus(request.getStatus());
        }
        if (request.getEffectiveFrom() != null) {
            doc.setEffectiveFrom(request.getEffectiveFrom());
        }
        if (request.getEffectiveTo() != null) {
            doc.setEffectiveTo(request.getEffectiveTo());
        }

        KnowledgeDocument saved = knowledgeDocumentRepository.save(doc);
        indexDocument(saved);
        return toResponse(saved);
    }

    @Transactional
    public KnowledgeDocumentResponse publishDocument(Long id) {
        KnowledgeDocument doc = requireAccessibleDocument(id);
        doc.setStatus(KnowledgeDocumentStatus.PUBLISHED);
        KnowledgeDocument saved = knowledgeDocumentRepository.save(doc);
        indexDocument(saved);
        return toResponse(saved);
    }

    @Transactional
    public KnowledgeDocumentResponse archiveDocument(Long id) {
        KnowledgeDocument doc = requireAccessibleDocument(id);
        doc.setStatus(KnowledgeDocumentStatus.ARCHIVED);
        KnowledgeDocument saved = knowledgeDocumentRepository.save(doc);
        return toResponse(saved);
    }

    @Transactional
    public KnowledgeDocumentResponse reindexDocument(Long id) {
        KnowledgeDocument doc = requireAccessibleDocument(id);
        indexDocument(doc);
        return toResponse(doc);
    }

    @Transactional
    public Map<String, Object> reindexAllPublished() {
        List<KnowledgeDocument> publishedDocs = knowledgeDocumentRepository.findByStatus(KnowledgeDocumentStatus.PUBLISHED);
        int totalChunks = 0;
        int embeddedChunks = 0;

        for (KnowledgeDocument doc : publishedDocs) {
            List<KnowledgeChunk> indexed = indexDocument(doc);
            totalChunks += indexed.size();
            embeddedChunks += (int) indexed.stream()
                    .filter(c -> c.getEmbedding() != null && !c.getEmbedding().isEmpty())
                    .count();
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("documentsIndexed", publishedDocs.size());
        summary.put("totalChunks", totalChunks);
        summary.put("embeddedChunks", embeddedChunks);
        summary.put("embeddingEnabled", geminiEmbeddingService.isEnabled());
        summary.put("embeddingModel", geminiEmbeddingService.getEmbeddingModel());
        return summary;
    }

    @Transactional
    public void deleteDocument(Long id) {
        KnowledgeDocument doc = requireAccessibleDocument(id);
        knowledgeChunkRepository.deleteByDocument_Id(doc.getId());
        knowledgeChunkRepository.flush();
        knowledgeDocumentRepository.delete(doc);
    }

    @Transactional
    public List<KnowledgeChunk> indexDocument(KnowledgeDocument doc) {
        knowledgeChunkRepository.deleteByDocument_Id(doc.getId());
        knowledgeChunkRepository.flush();

        List<String> pieces = textChunkingService.chunkText(doc.getContent());
        if (pieces.isEmpty()) {
            return List.of();
        }

        Long brandId = doc.getBrand() != null ? doc.getBrand().getId() : null;
        String brandName = doc.getBrand() != null ? doc.getBrand().getName() : null;
        String embeddingModel = geminiEmbeddingService.isEnabled() ? geminiEmbeddingService.getEmbeddingModel() : null;

        List<KnowledgeChunk> chunks = new ArrayList<>(pieces.size());
        for (int i = 0; i < pieces.size(); i++) {
            String content = pieces.get(i);
            List<Double> embedding = geminiEmbeddingService.embedDocument(doc.getTitle(), content);
            chunks.add(KnowledgeChunk.builder()
                    .document(doc)
                    .chunkIndex(i)
                    .content(content)
                    .charCount(content.length())
                    .tokenEstimate(textChunkingService.estimateTokens(content))
                    .embedding(embedding.isEmpty() ? null : embedding)
                    .embeddingModel(embedding.isEmpty() ? null : embeddingModel)
                    .documentCode(doc.getDocumentCode())
                    .documentTitle(doc.getTitle())
                    .documentType(doc.getDocumentType())
                    .brandId(brandId)
                    .brandName(brandName)
                    .version(doc.getVersion())
                    .sourceUrl(doc.getSourceUrl())
                    .build());
        }

        return knowledgeChunkRepository.saveAll(chunks);
    }

    private KnowledgeDocument requireAccessibleDocument(Long id) {
        KnowledgeDocument doc = knowledgeDocumentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài liệu tri thức với id: " + id));

        if (staffBrandAccessService.hasGlobalAccess()) {
            return doc;
        }

        Brand staffBrand = staffBrandAccessService.requireCurrentStaffBrand();
        Long docBrandId = doc.getBrand() != null ? doc.getBrand().getId() : null;
        if (docBrandId == null || !docBrandId.equals(staffBrand.getId())) {
            throw new UnauthorizedException("Bạn chỉ có quyền quản lý tài liệu thuộc thương hiệu của mình");
        }
        return doc;
    }

    private Brand resolveBrandForWrite(Long requestedBrandId) {
        if (staffBrandAccessService.hasGlobalAccess()) {
            if (requestedBrandId == null) {
                return null;
            }
            return brandRepository.findById(requestedBrandId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thương hiệu với id: " + requestedBrandId));
        }

        Brand staffBrand = staffBrandAccessService.requireCurrentStaffBrand();
        if (requestedBrandId != null && !requestedBrandId.equals(staffBrand.getId())) {
            throw new UnauthorizedException("Bạn chỉ có thể tạo hoặc cập nhật tài liệu cho thương hiệu của mình");
        }
        return staffBrand;
    }

    private KnowledgeDocumentResponse toResponse(KnowledgeDocument doc) {
        List<KnowledgeChunk> chunks = knowledgeChunkRepository.findByDocument_IdOrderByChunkIndexAsc(doc.getId());
        long embeddedCount = chunks.stream()
                .filter(c -> c.getEmbedding() != null && !c.getEmbedding().isEmpty())
                .count();

        return KnowledgeDocumentResponse.builder()
                .id(doc.getId())
                .documentCode(doc.getDocumentCode())
                .title(doc.getTitle())
                .documentType(doc.getDocumentType())
                .content(doc.getContent())
                .brandId(doc.getBrand() != null ? doc.getBrand().getId() : null)
                .brandName(doc.getBrand() != null ? doc.getBrand().getName() : null)
                .sourceUrl(doc.getSourceUrl())
                .version(doc.getVersion())
                .status(doc.getStatus())
                .effectiveFrom(doc.getEffectiveFrom())
                .effectiveTo(doc.getEffectiveTo())
                .chunkCount(chunks.size())
                .embeddedChunkCount(embeddedCount)
                .createdAt(doc.getCreatedAt())
                .updatedAt(doc.getUpdatedAt())
                .build();
    }

    private KnowledgeChunkResponse toChunkResponse(KnowledgeChunk chunk) {
        return KnowledgeChunkResponse.builder()
                .id(chunk.getId())
                .chunkIndex(chunk.getChunkIndex())
                .content(chunk.getContent())
                .charCount(chunk.getCharCount())
                .tokenEstimate(chunk.getTokenEstimate())
                .hasEmbedding(chunk.getEmbedding() != null && !chunk.getEmbedding().isEmpty())
                .embeddingModel(chunk.getEmbeddingModel())
                .documentCode(chunk.getDocumentCode())
                .documentTitle(chunk.getDocumentTitle())
                .documentType(chunk.getDocumentType())
                .brandName(chunk.getBrandName())
                .version(chunk.getVersion())
                .sourceUrl(chunk.getSourceUrl())
                .build();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
