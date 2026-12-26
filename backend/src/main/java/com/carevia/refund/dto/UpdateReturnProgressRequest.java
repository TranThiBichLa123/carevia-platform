package com.carevia.refund.dto;

import com.carevia.shared.constant.ReturnProgressStep;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateReturnProgressRequest {
    private ReturnProgressStep step;
    private String note;
    private String internalNote;
}
