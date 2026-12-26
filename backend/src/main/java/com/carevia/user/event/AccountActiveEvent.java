package com.carevia.user.event;

import com.carevia.user.entity.Account;
import lombok.Getter; // Thêm dòng này
import lombok.AllArgsConstructor;

@Getter // Thêm dòng này để tự tạo hàm getAccount() và getToken()
@AllArgsConstructor
public class AccountActiveEvent {
    private final Account account;
    private final String token;
}