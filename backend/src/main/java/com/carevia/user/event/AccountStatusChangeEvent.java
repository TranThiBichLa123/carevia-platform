package com.carevia.user.event;

import com.carevia.user.entity.Account;
import com.carevia.shared.constant.AccountActionType;

public record AccountStatusChangeEvent (
     Account account,
     AccountActionType actionType,
     String reason
){}
