package com.carevia.config.database;

import com.carevia.shared.constant.NotificationStatus;
import com.carevia.shared.constant.NotificationType;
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
 * Synchronizes PostgreSQL CHECK constraints for enum columns in the {@code notifications} table.
 *
 * Hibernate (ddl-auto: update) creates CHECK constraints only when the table is first created and
 * does not update them when new values (e.g. REFUND_CREATED, REFUND_UPDATED, REFUND_SUCCESS,
 * REFUND_FAILED, CHAT_MESSAGE) are added to {@link NotificationType}.
 */
@Slf4j
@Component
public class NotificationSchemaSynchronizer implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    public NotificationSchemaSynchronizer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!isPostgres()) {
            return;
        }
        syncEnumCheck("notifications", "notification_type", NotificationType.class);
        syncEnumCheck("notifications", "status", NotificationStatus.class);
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
