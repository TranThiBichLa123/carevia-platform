package com.carevia.booking.dto;

import lombok.Data;

@Data
public class UpdateBookingStatusRequest {
    private String status;
    private String note;
    private String cancelReason;
}
