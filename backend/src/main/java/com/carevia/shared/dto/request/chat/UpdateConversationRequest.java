package com.carevia.shared.dto.request.chat;

import com.carevia.core.domain.chat.ConversationStatus;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Nhân viên cập nhật trạng thái xử lý / nhãn / phân công hội thoại.
 * Mọi trường đều optional: chỉ cập nhật trường được gửi lên.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateConversationRequest {

    private ConversationStatus status;

    @Size(max = 5, message = "Tối đa 5 nhãn cho một hội thoại")
    private List<@Size(max = 50, message = "Mỗi nhãn tối đa 50 ký tự") String> tags;

    /** null = bỏ phân công; giá trị = id của Staff thuộc cùng brand */
    private Long assignedStaffId;

    /** true nếu FE muốn xóa phân công (vì assignedStaffId null có nghĩa là "không gửi") */
    private boolean clearAssignedStaff;
}
