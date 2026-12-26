package com.carevia.ai.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class TextChunkingService {

    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]");
    private static final Pattern MULTI_HORIZONTAL_SPACE = Pattern.compile("[ \\t\\f]+");
    private static final Pattern MULTI_BLANK_LINES = Pattern.compile("\\n{3,}");
    private static final Pattern PARAGRAPH_SPLIT = Pattern.compile("\\n{2,}");
    private static final Pattern SENTENCE_SPLIT = Pattern.compile("(?<=[.!?])\\s+|\\n");

    private final int chunkSize;
    private final int chunkOverlap;

    @Autowired
    public TextChunkingService(
            @Value("${rag.chunk-size:600}") int chunkSize,
            @Value("${rag.chunk-overlap:100}") int chunkOverlap
    ) {
        this.chunkSize = Math.max(100, chunkSize);
        this.chunkOverlap = Math.max(0, Math.min(chunkOverlap, this.chunkSize / 2));
    }

    public TextChunkingService() {
        this(600, 100);
    }

    public String cleanText(String raw) {
        if (raw == null) {
            return "";
        }

        String text = raw
                .replace("\r\n", "\n")
                .replace("\r", "\n");
        text = CONTROL_CHARS.matcher(text).replaceAll("");
        text = MULTI_HORIZONTAL_SPACE.matcher(text).replaceAll(" ");

        // Trim trailing/leading spaces on each line while preserving paragraph breaks
        String[] lines = text.split("\n", -1);
        StringBuilder normalized = new StringBuilder(text.length());
        for (int i = 0; i < lines.length; i++) {
            normalized.append(lines[i].trim());
            if (i < lines.length - 1) {
                normalized.append('\n');
            }
        }

        return MULTI_BLANK_LINES.matcher(normalized.toString()).replaceAll("\n\n").trim();
    }

    public List<String> chunkText(String raw) {
        String cleaned = cleanText(raw);
        if (cleaned.isBlank()) {
            return List.of();
        }

        if (cleaned.length() <= chunkSize) {
            return List.of(cleaned);
        }

        String[] paragraphs = PARAGRAPH_SPLIT.split(cleaned);
        List<String> units = new ArrayList<>();
        for (String paragraph : paragraphs) {
            String trimmed = paragraph.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            if (trimmed.length() <= chunkSize) {
                units.add(trimmed);
            } else {
                units.addAll(splitOversizedParagraph(trimmed));
            }
        }

        List<String> chunks = new ArrayList<>();
        StringBuilder current = new StringBuilder();

        for (String unit : units) {
            if (current.isEmpty()) {
                current.append(unit);
                continue;
            }

            String separator = "\n\n";
            if (current.length() + separator.length() + unit.length() <= chunkSize) {
                current.append(separator).append(unit);
            } else {
                String completedChunk = current.toString().trim();
                chunks.add(completedChunk);

                String overlap = extractTailOverlap(completedChunk);
                current = new StringBuilder();
                if (!overlap.isEmpty() && overlap.length() + 1 + unit.length() <= chunkSize) {
                    current.append(overlap).append('\n').append(unit);
                } else {
                    current.append(unit);
                }
            }
        }

        if (!current.isEmpty()) {
            chunks.add(current.toString().trim());
        }

        return chunks;
    }

    public int estimateTokens(String text) {
        if (text == null || text.isBlank()) {
            return 0;
        }
        String[] words = text.trim().split("\\s+");
        return Math.max(1, (int) Math.ceil(words.length * 1.3));
    }

    private List<String> splitOversizedParagraph(String paragraph) {
        List<String> result = new ArrayList<>();
        String[] sentences = SENTENCE_SPLIT.split(paragraph);
        StringBuilder buffer = new StringBuilder();

        for (String sentence : sentences) {
            String trimmed = sentence.trim();
            if (trimmed.isEmpty()) {
                continue;
            }

            if (trimmed.length() > chunkSize) {
                if (!buffer.isEmpty()) {
                    result.add(buffer.toString().trim());
                    buffer = new StringBuilder();
                }
                result.addAll(splitByWords(trimmed));
                continue;
            }

            if (buffer.isEmpty()) {
                buffer.append(trimmed);
            } else if (buffer.length() + 1 + trimmed.length() <= chunkSize) {
                buffer.append(' ').append(trimmed);
            } else {
                result.add(buffer.toString().trim());
                buffer = new StringBuilder(trimmed);
            }
        }

        if (!buffer.isEmpty()) {
            result.add(buffer.toString().trim());
        }

        return result;
    }

    private List<String> splitByWords(String text) {
        List<String> result = new ArrayList<>();
        String[] words = text.split("\\s+");
        StringBuilder buffer = new StringBuilder();

        for (String word : words) {
            if (buffer.isEmpty()) {
                buffer.append(word);
            } else if (buffer.length() + 1 + word.length() <= chunkSize) {
                buffer.append(' ').append(word);
            } else {
                result.add(buffer.toString().trim());
                buffer = new StringBuilder(word);
            }
        }

        if (!buffer.isEmpty()) {
            result.add(buffer.toString().trim());
        }

        return result;
    }

    private String extractTailOverlap(String text) {
        if (chunkOverlap <= 0 || text == null || text.isBlank()) {
            return "";
        }
        if (text.length() <= chunkOverlap) {
            return text.trim();
        }

        int start = text.length() - chunkOverlap;
        int spaceIdx = text.indexOf(' ', start);
        if (spaceIdx > start && spaceIdx < text.length() - 1) {
            return text.substring(spaceIdx + 1).trim();
        }
        return text.substring(start).trim();
    }
}
