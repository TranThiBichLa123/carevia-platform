package com.carevia.config.database;

import com.carevia.shared.constant.NotificationType;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationSchemaSynchronizerTest {

    private static final String TABLE = "notifications";
    private static final String CONSTRAINT = "notifications_notification_type_check";

    @Mock
    private JdbcTemplate jdbcTemplate;

    @InjectMocks
    private NotificationSchemaSynchronizer synchronizer;

    @Test
    void recreatesConstraintWhenRefundAndChatTypesAreMissing() {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class), eq(TABLE))).thenReturn(TABLE);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class), eq(TABLE), eq(CONSTRAINT)))
                .thenReturn(List.of("CHECK (((notification_type)::text = ANY ((ARRAY['ORDER_CREATED'::character varying, "
                        + "'ORDER_COMPLETED'::character varying, 'SYSTEM'::character varying])::text[])))"));

        synchronizer.syncEnumCheck(TABLE, "notification_type", NotificationType.class);

        String expectedAllowed = Arrays.stream(NotificationType.values())
                .map(value -> "'" + value.name() + "'")
                .collect(Collectors.joining(", "));
        verify(jdbcTemplate).execute("ALTER TABLE " + TABLE + " DROP CONSTRAINT IF EXISTS " + CONSTRAINT);
        verify(jdbcTemplate).execute("ALTER TABLE " + TABLE + " ADD CONSTRAINT " + CONSTRAINT
                + " CHECK (notification_type IN (" + expectedAllowed + "))");
    }

    @Test
    void leavesUpToDateConstraintUntouched() {
        String allValues = Arrays.stream(NotificationType.values())
                .map(value -> "'" + value.name() + "'")
                .collect(Collectors.joining(", "));
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class), eq(TABLE))).thenReturn(TABLE);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class), eq(TABLE), eq(CONSTRAINT)))
                .thenReturn(List.of("CHECK (notification_type IN (" + allValues + "))"));

        synchronizer.syncEnumCheck(TABLE, "notification_type", NotificationType.class);

        verify(jdbcTemplate, never()).execute(anyString());
    }

    @Test
    void skipsMissingTable() {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class), eq(TABLE))).thenReturn(null);

        synchronizer.syncEnumCheck(TABLE, "notification_type", NotificationType.class);

        verify(jdbcTemplate, never()).execute(anyString());
    }
}
