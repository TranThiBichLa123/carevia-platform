package com.carevia.user.event;

import com.carevia.user.entity.Account;

public record AccountActivatedEvent(Account account) {
}
