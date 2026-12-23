package com.carevia.config.database;

import com.carevia.core.domain.chat.ChatMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChatSchemaSynchronizerTest {

    private static final String TABLE = "client_brand_chat_messages";
    private static final String CONSTRAINT = "client_brand_chat_messages_type_check";

    @Mock
    private JdbcTemplate jdbcTemplate;

    @InjectMocks
    private ChatSchemaSynchronizer synchronizer;

    @Test
    void recreatesConstraintWhenEnumValuesAreMissing() {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class), eq(TABLE))).thenReturn(TABLE);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class), eq(TABLE), eq(CONSTRAINT)))
                .thenReturn(List.of("CHECK (((type)::text = ANY ((ARRAY['CHAT'::character varying, "
                        + "'LEAVE'::character varying, 'JOIN'::character varying])::text[])))"));

        synchronizer.syncEnumCheck(TABLE, "type", ChatMessage.MessageType.class);

        verify(jdbcTemplate).execute("ALTER TABLE " + TABLE + " DROP CONSTRAINT IF EXISTS " + CONSTRAINT);
        verify(jdbcTemplate).execute("ALTER TABLE " + TABLE + " ADD CONSTRAINT " + CONSTRAINT
                + " CHECK (type IN ('CHAT', 'LEAVE', 'JOIN', 'PRODUCT', 'ORDER', 'VOUCHER'))");
    }

    @Test
    void leavesUpToDateConstraintUntouched() {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class), eq(TABLE))).thenReturn(TABLE);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class), eq(TABLE), eq(CONSTRAINT)))
                .thenReturn(List.of("CHECK (type IN ('CHAT', 'LEAVE', 'JOIN', 'PRODUCT', 'ORDER', 'VOUCHER'))"));

        synchronizer.syncEnumCheck(TABLE, "type", ChatMessage.MessageType.class);

        verify(jdbcTemplate, never()).execute(anyString());
    }

    @Test
    void skipsMissingTable() {
        when(jdbcTemplate.queryForObject(anyString(), eq(String.class), eq(TABLE))).thenReturn(null);

        synchronizer.syncEnumCheck(TABLE, "type", ChatMessage.MessageType.class);

        verify(jdbcTemplate, never()).execute(anyString());
    }
}
