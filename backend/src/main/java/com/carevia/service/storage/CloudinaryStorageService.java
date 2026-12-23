package com.carevia.service.storage;


import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import com.carevia.shared.exception.UploadFileException;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CloudinaryStorageService {

    private final static Logger log = LoggerFactory.getLogger(CloudinaryStorageService.class);
    private final Cloudinary cloudinary;

    @Value("${app.avatar.folder}")
    private String baseFolder;

    @Value("${app.course.thumbnail.folder:course_thumbnails}")
    private String courseThumbnailFolder;

    @Value("${app.device.image.folder:device/devices}")
    private String deviceImageFolder;

    @Value("${app.brand.image.folder:brand/logos}")
    private String brandImageFolder;

    @Value("${app.review.image.folder:review/images}")
    private String reviewImageFolder;

    @Value("${app.refund.evidence.folder:refund/evidences}")
    private String refundEvidenceFolder;

    private static final long MAX_EVIDENCE_IMAGE_SIZE_BYTES = 5L * 1024 * 1024; // 5MB
    private static final long MAX_EVIDENCE_VIDEO_SIZE_BYTES = 50L * 1024 * 1024; // 50MB
    private static final java.util.Set<String> ALLOWED_EVIDENCE_IMAGE_TYPES = java.util.Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp"
    );
    private static final java.util.Set<String> ALLOWED_EVIDENCE_VIDEO_TYPES = java.util.Set.of(
            "video/mp4", "video/quicktime", "video/webm"
    );

    public UploadResult uploadAvatar(MultipartFile file, Long userId, String existingPublicId) {
        try {
            String publicId = String.format("user_%d_avatar", userId);

            Map<String, Object> options = ObjectUtils.asMap(
                    "public_id", publicId,
                    "folder", baseFolder,
                    "overwrite", true,
                    "resource_type", "image",
                    "quality", "auto",
                    "fetch_format", "auto"
            );

            // Upload (bytes)
            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), options);

            String secureUrl = (String) result.get("secure_url");
            String uploadedPublicId = (String) result.get("public_id");

            // Return both url and public id
            return new UploadResult(secureUrl, uploadedPublicId);

        } catch (IOException e) {
            throw new UploadFileException("Failed to upload to Cloudinary");
        } catch (Exception e) {
            throw new UploadFileException("Cloudinary upload error: " + e.getMessage());
        }
    }

    public UploadResult uploadCourseThumbnail(MultipartFile file, Long courseId, String existingPublicId) {
        try {
            String publicId = String.format("course_%d_thumbnail", courseId);

            Map<String, Object> options = ObjectUtils.asMap(
                    "public_id", publicId,
                    "folder", courseThumbnailFolder,
                    "overwrite", true,
                    "resource_type", "image",
                    "quality", "auto",
                    "fetch_format", "auto"
            );

            // Upload (bytes)
            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), options);

            String secureUrl = (String) result.get("secure_url");
            String uploadedPublicId = (String) result.get("public_id");

            // Delete old thumbnail if exists and is different
            if (existingPublicId != null && !existingPublicId.equals(uploadedPublicId)) {
                deleteByPublicId(existingPublicId);
            }

            // Return both url and public id
            return new UploadResult(secureUrl, uploadedPublicId);

        } catch (IOException e) {
            throw new UploadFileException("Failed to upload course thumbnail to Cloudinary");
        } catch (Exception e) {
            throw new UploadFileException("Cloudinary upload error: " + e.getMessage());
        }
    }

    public UploadResult uploadDeviceImage(MultipartFile file, Long deviceId, String existingPublicId) {
        try {
            String publicId = resolveDeviceImagePublicId(deviceId, existingPublicId);

            Map<String, Object> options = ObjectUtils.asMap(
                    "public_id", publicId,
                    "folder", deviceImageFolder,
                    "overwrite", true,
                    "resource_type", "image",
                    "quality", "auto",
                    "fetch_format", "auto"
            );

            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), options);

            String secureUrl = (String) result.get("secure_url");
            String uploadedPublicId = (String) result.get("public_id");

            if (existingPublicId != null && !existingPublicId.isBlank() && !existingPublicId.equals(uploadedPublicId)) {
                deleteByPublicId(existingPublicId);
            }

            return new UploadResult(secureUrl, uploadedPublicId);
        } catch (IOException e) {
            throw new UploadFileException("Failed to upload device image to Cloudinary");
        } catch (Exception e) {
            throw new UploadFileException("Cloudinary upload error: " + e.getMessage());
        }
    }

    public UploadResult uploadBrandImage(MultipartFile file, Long brandId, String existingPublicId) {
        try {
            String publicId = resolveBrandImagePublicId(brandId, existingPublicId);

            Map<String, Object> options = ObjectUtils.asMap(
                    "public_id", publicId,
                    "folder", brandImageFolder,
                    "overwrite", true,
                    "resource_type", "image",
                    "quality", "auto",
                    "fetch_format", "auto"
            );

            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), options);

            String secureUrl = (String) result.get("secure_url");
            String uploadedPublicId = (String) result.get("public_id");

            if (existingPublicId != null && !existingPublicId.isBlank() && !existingPublicId.equals(uploadedPublicId)) {
                deleteByPublicId(existingPublicId);
            }

            return new UploadResult(secureUrl, uploadedPublicId);
        } catch (IOException e) {
            throw new UploadFileException("Failed to upload brand image to Cloudinary");
        } catch (Exception e) {
            throw new UploadFileException("Cloudinary upload error: " + e.getMessage());
        }
    }

    public UploadResult uploadReviewImage(MultipartFile file, Long deviceId) {
        try {
            String publicId = resolveReviewImagePublicId(deviceId);

            Map<String, Object> options = ObjectUtils.asMap(
                    "public_id", publicId,
                    "folder", reviewImageFolder,
                    "overwrite", false,
                    "resource_type", "image",
                    "quality", "auto",
                    "fetch_format", "auto"
            );

            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), options);

            String secureUrl = (String) result.get("secure_url");
            String uploadedPublicId = (String) result.get("public_id");

            return new UploadResult(secureUrl, uploadedPublicId);
        } catch (IOException e) {
            throw new UploadFileException("Failed to upload review image to Cloudinary");
        } catch (Exception e) {
            throw new UploadFileException("Cloudinary upload error: " + e.getMessage());
        }
    }

    public static String normalizeEvidenceContentType(String rawContentType, String fileName) {
        String ct = rawContentType != null ? rawContentType.trim().toLowerCase() : "";
        if (ALLOWED_EVIDENCE_IMAGE_TYPES.contains(ct)) {
            return "image/jpg".equals(ct) ? "image/jpeg" : ct;
        }
        if (ALLOWED_EVIDENCE_VIDEO_TYPES.contains(ct)) {
            return ct;
        }
        // Fallback by extension when browsers (e.g. Windows/Safari) send empty or octet-stream
        if (ct.isBlank() || "application/octet-stream".equals(ct)) {
            String lowerName = fileName != null ? fileName.trim().toLowerCase() : "";
            if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
                return "image/jpeg";
            }
            if (lowerName.endsWith(".png")) {
                return "image/png";
            }
            if (lowerName.endsWith(".webp")) {
                return "image/webp";
            }
            if (lowerName.endsWith(".mp4")) {
                return "video/mp4";
            }
            if (lowerName.endsWith(".mov")) {
                return "video/quicktime";
            }
            if (lowerName.endsWith(".webm")) {
                return "video/webm";
            }
        }
        return ct;
    }

    public static boolean isVideoContentType(String contentType, String fileName) {
        String normalized = normalizeEvidenceContentType(contentType, fileName);
        return ALLOWED_EVIDENCE_VIDEO_TYPES.contains(normalized);
    }

    public UploadResult uploadRefundEvidence(MultipartFile file, Long accountId) {
        if (file == null || file.isEmpty()) {
            throw new UploadFileException("Tệp minh chứng không được để trống");
        }

        String normalizedType = normalizeEvidenceContentType(file.getContentType(), file.getOriginalFilename());
        boolean isImage = ALLOWED_EVIDENCE_IMAGE_TYPES.contains(normalizedType);
        boolean isVideo = ALLOWED_EVIDENCE_VIDEO_TYPES.contains(normalizedType);

        if (!isImage && !isVideo) {
            throw new UploadFileException("Chỉ hỗ trợ ảnh (JPG, PNG, WEBP ≤ 5MB) hoặc video (MP4, MOV, WEBM ≤ 50MB)");
        }

        if (isImage && file.getSize() > MAX_EVIDENCE_IMAGE_SIZE_BYTES) {
            throw new UploadFileException("Dung lượng ảnh minh chứng vượt quá giới hạn 5MB");
        }
        if (isVideo && file.getSize() > MAX_EVIDENCE_VIDEO_SIZE_BYTES) {
            throw new UploadFileException("Dung lượng video minh chứng vượt quá giới hạn 50MB");
        }

        try {
            byte[] bytes = file.getBytes();
            Map<String, Object> options;
            String publicId = String.format("refund_u%d_%s", accountId != null ? accountId : 0L, UUID.randomUUID());

            if (isImage) {
                if (!isValidImageMagicBytes(bytes)) {
                    throw new UploadFileException("Nội dung tệp không phải hình ảnh hợp lệ (JPG/PNG/WEBP)");
                }
                options = ObjectUtils.asMap(
                        "public_id", publicId,
                        "folder", refundEvidenceFolder,
                        "overwrite", false,
                        "resource_type", "image",
                        "quality", "auto",
                        "fetch_format", "auto"
                );
            } else {
                if (!isValidVideoMagicBytes(bytes)) {
                    throw new UploadFileException("Nội dung tệp không phải video hợp lệ (MP4/MOV/WEBM)");
                }
                options = ObjectUtils.asMap(
                        "public_id", publicId,
                        "folder", refundEvidenceFolder,
                        "overwrite", false,
                        "resource_type", "video"
                );
            }

            Map<?, ?> result = cloudinary.uploader().upload(bytes, options);
            String secureUrl = (String) result.get("secure_url");
            String uploadedPublicId = (String) result.get("public_id");
            return new UploadResult(secureUrl, uploadedPublicId, normalizedType);
        } catch (UploadFileException e) {
            throw e;
        } catch (IOException e) {
            throw new UploadFileException("Không thể đọc nội dung tệp minh chứng");
        } catch (Exception e) {
            throw new UploadFileException("Lỗi tải lên minh chứng: " + e.getMessage());
        }
    }

    private boolean isValidVideoMagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return false;
        }
        // MP4 / MOV (ISO Base Media File Format): bytes 4..7 is box type ftyp/moov/mdat/wide/free
        String boxType = new String(bytes, 4, 4, java.nio.charset.StandardCharsets.US_ASCII);
        if ("ftyp".equals(boxType) || "moov".equals(boxType) || "mdat".equals(boxType)
                || "wide".equals(boxType) || "free".equals(boxType)) {
            return true;
        }
        // WebM / Matroska (EBML header): 1A 45 DF A3
        if ((bytes[0] & 0xFF) == 0x1A && (bytes[1] & 0xFF) == 0x45
                && (bytes[2] & 0xFF) == 0xDF && (bytes[3] & 0xFF) == 0xA3) {
            return true;
        }
        return false;
    }

    private boolean isValidImageMagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return false;
        }
        // JPEG: FF D8 FF
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return true;
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47) {
            return true;
        }
        // WEBP: RIFF....WEBP
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return true;
        }
        return false;
    }

    private String resolveDeviceImagePublicId(Long deviceId, String existingPublicId) {
        if (deviceId != null) {
            return String.format("device_%d_image", deviceId);
        }
        if (existingPublicId != null && !existingPublicId.isBlank()) {
            int slashIndex = existingPublicId.lastIndexOf('/');
            return slashIndex >= 0 ? existingPublicId.substring(slashIndex + 1) : existingPublicId;
        }
        return "device_draft_" + UUID.randomUUID();
    }

    private String resolveBrandImagePublicId(Long brandId, String existingPublicId) {
        if (brandId != null) {
            return String.format("brand_%d_logo", brandId);
        }
        if (existingPublicId != null && !existingPublicId.isBlank()) {
            int slashIndex = existingPublicId.lastIndexOf('/');
            return slashIndex >= 0 ? existingPublicId.substring(slashIndex + 1) : existingPublicId;
        }
        return "brand_draft_" + UUID.randomUUID();
    }

    private String resolveReviewImagePublicId(Long deviceId) {
        if (deviceId != null) {
            return String.format("device_%d_review_%s", deviceId, UUID.randomUUID());
        }
        return "review_" + UUID.randomUUID();
    }

    public void deleteByPublicId(String publicId) {
        deleteByPublicId(publicId, "image");
    }

    public void deleteByPublicId(String publicId, String resourceType) {
        if (publicId == null || publicId.isBlank()) return;
        String effectiveType = (resourceType != null && !resourceType.isBlank()) ? resourceType : "image";
        try {
            cloudinary.uploader().destroy(publicId, ObjectUtils.asMap("resource_type", effectiveType));
        } catch (Exception ex) {
            // Log but do not rethrow to avoid breaking user flow
            log.error("Failed to delete Cloudinary {} resource with publicId {}: {}", effectiveType, publicId, ex.getMessage());
        }
    }

    public static class UploadResult {
        private final String url;
        private final String publicId;
        private final String contentType;
        public UploadResult(String url, String publicId) { this(url, publicId, null); }
        public UploadResult(String url, String publicId, String contentType) {
            this.url = url;
            this.publicId = publicId;
            this.contentType = contentType;
        }
        public String getUrl() { return url; }
        public String getPublicId() { return publicId; }
        public String getContentType() { return contentType; }
    }


}

