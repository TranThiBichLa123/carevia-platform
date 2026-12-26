package com.carevia.ai.service;

import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

@Component
public class KnowledgeIntentDetector {

    private static final Pattern COMBINING_MARKS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");

    private static final List<String> POLICY_KEYWORDS = List.of(
            "chinh sach",
            "quy dinh",
            "dieu khoan",
            "doi tra",
            "tra hang",
            "hoan tien",
            "refund",
            "bao hanh",
            "warranty",
            "zalopay",
            "paypal",
            "qua han thanh toan",
            "timeout",
            "huy don",
            "huy lich",
            "quy trinh dat lich",
            "dieu kien dat lich",
            "chinh sach dat lich",
            "phi van chuyen",
            "giao hang"
    );

    private static final List<String> DEVICE_GUIDE_KEYWORDS = List.of(
            "huong dan su dung",
            "cach su dung",
            "cach dung",
            "su dung nhu the nao",
            "dung nhu the nao",
            "dung ra sao",
            "ve sinh thiet bi",
            "cach ve sinh",
            "bao quan",
            "tan suat su dung",
            "sac pin",
            "luu y khi dung",
            "luu y an toan"
    );

    private static final List<String> FAQ_KEYWORDS = List.of(
            "carevia la gi",
            "carevia co",
            "carevia ho tro",
            "faq",
            "cau hoi thuong gap",
            "lien he nhan vien",
            "gap nhan vien",
            "cham soc khach hang",
            "trai nghiem thiet bi",
            "showroom",
            "dat lich"
    );

    public boolean isKnowledgeQuestion(String message) {
        return detectTopic(message).isPresent();
    }

    public Optional<KnowledgeDocumentType> detectTopic(String message) {
        String normalized = normalizeVietnamese(message);
        if (normalized.isBlank()) {
            return Optional.empty();
        }

        int policyHits = countMatches(normalized, POLICY_KEYWORDS);
        int guideHits = countMatches(normalized, DEVICE_GUIDE_KEYWORDS);
        int faqHits = countMatches(normalized, FAQ_KEYWORDS);

        int maxHits = Math.max(policyHits, Math.max(guideHits, faqHits));
        if (maxHits == 0) {
            return Optional.empty();
        }

        if (guideHits == maxHits) {
            return Optional.of(KnowledgeDocumentType.DEVICE_GUIDE);
        }
        if (policyHits == maxHits) {
            return Optional.of(KnowledgeDocumentType.POLICY);
        }
        return Optional.of(KnowledgeDocumentType.FAQ);
    }

    private int countMatches(String normalizedText, List<String> keywords) {
        int hits = 0;
        for (String keyword : keywords) {
            if (normalizedText.contains(keyword)) {
                hits++;
            }
        }
        return hits;
    }

    static String normalizeVietnamese(String input) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String lower = input.toLowerCase(Locale.ROOT).trim();
        String nfd = Normalizer.normalize(lower, Normalizer.Form.NFD);
        return COMBINING_MARKS.matcher(nfd)
                .replaceAll("")
                .replace('đ', 'd')
                .replaceAll("\\s+", " ");
    }
}
