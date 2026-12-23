package com.carevia.config.database;

import com.carevia.core.domain.chat.AttachmentType;
import com.carevia.core.domain.chat.ChatMessage;
import com.carevia.core.domain.chat.ConversationStatus;
import com.carevia.core.domain.chat.MessageSender;
import com.carevia.core.domain.chat.MessageStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Đồng bộ CHECK constraint của các cột enum trong module chat.
 *
 * Hibernate (ddl-auto: update) tạo constraint dạng {@code type IN ('CHAT','LEAVE','JOIN')}
 * ở lần tạo bảng đầu tiên nhưng KHÔNG cập nhật lại khi enum có thêm giá trị mới
 * (PRODUCT, ORDER, VOUCHER...). Khi đó mọi INSERT với giá trị mới đều bị Postgres từ chối.
 * Runner này chạy sau khi Hibernate cập nhật schema và dựng lại constraint nếu thiếu giá trị.
 */
@Slf4j
@Component
public class ChatSchemaSynchronizer implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    public ChatSchemaSynchronizer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!isPostgres()) {
            return;
        }
        syncEnumCheck("client_brand_chat_messages", "type", ChatMessage.MessageType.class);
        syncEnumCheck("client_brand_chat_messages", "status", MessageStatus.class);
        syncEnumCheck("client_brand_chat_messages", "sender_type", MessageSender.class);
        syncEnumCheck("chat_attachments", "type", AttachmentType.class);
        syncEnumCheck("chat_conversations", "status", ConversationStatus.class);
    }

    <E extends Enum<E>> void syncEnumCheck(String table, String column, Class<E> enumType) {
        List<String> values = Arrays.stream(enumType.getEnumConstants()).map(Enum::name).toList();
        String constraint = table + "_" + column + "_check";
        try {
            String tableExists = jdbcTemplate.queryForObject(
                    "SELECT to_regclass(?)::text", String.class, table);
            if (tableExists == null) {
                return;
            }

            List<String> definitions = jdbcTemplate.queryForList(
                    "SELECT pg_get_constraintdef(c.oid) FROM pg_constraint c "
                            + "JOIN pg_class t ON t.oid = c.conrelid "
                            + "WHERE c.contype = 'c' AND t.relname = ? AND c.conname = ?",
                    String.class, table, constraint);
            if (!definitions.isEmpty() && containsAll(definitions.get(0), values)) {
                return;
            }

            String allowed = values.stream()
                    .map(value -> "'" + value + "'")
                    .collect(Collectors.joining(", "));
            jdbcTemplate.execute("ALTER TABLE " + table + " DROP CONSTRAINT IF EXISTS " + constraint);
            jdbcTemplate.execute("ALTER TABLE " + table + " ADD CONSTRAINT " + constraint
                    + " CHECK (" + column + " IN (" + allowed + "))");
            log.info("Synchronized check constraint {} with values {}", constraint, values);
        } catch (DataAccessException exception) {
            log.warn("Unable to synchronize check constraint {}: {}", constraint, exception.getMessage());
        }
    }

    private boolean containsAll(String definition, List<String> values) {
        return values.stream().allMatch(value -> definition.contains("'" + value + "'"));
    }

    private boolean isPostgres() {
        try {
            String product = jdbcTemplate.execute((ConnectionCallback<String>) connection ->
                    connection.getMetaData().getDatabaseProductName());
            return product != null && product.toLowerCase().contains("postgres");
        } catch (DataAccessException exception) {
            log.warn("Unable to detect database product: {}", exception.getMessage());
            return false;
        }
    }
}
