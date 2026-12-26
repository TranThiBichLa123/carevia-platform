-- Idempotent seed data for Carevia RAG Knowledge Base (knowledge_documents)
-- Run manually in PostgreSQL / pgAdmin after Hibernate creates the tables.
-- After seeding, call POST /api/v1/ai/knowledge-documents/reindex-all (Admin)
-- to generate persisted chunks & Gemini vector embeddings in knowledge_chunks.
-- Even before reindexing, KnowledgeSearchService falls back to ephemeral chunking + keyword scoring.

INSERT INTO knowledge_documents (
    document_code,
    title,
    document_type,
    content,
    source_url,
    version,
    status,
    effective_from,
    created_at,
    updated_at
)
VALUES
(
    'POL-RETURN-001',
    'Chính sách đổi trả và hoàn tiền Carevia',
    'POLICY',
    $$Chính sách đổi trả hàng tại Carevia chỉ áp dụng cho các đơn hàng ở trạng thái COMPLETED (đã giao hoàn tất) trong vòng 7 ngày kể từ thời điểm đơn hàng được cập nhật hoàn tất (updatedAt).

Khách hàng cần gửi yêu cầu trả hàng (ORDER_RETURN) kèm lý do và hình ảnh/bằng chứng minh họa tình trạng sản phẩm. Nhân viên thương hiệu (Brand Staff) phụ trách sản phẩm sẽ kiểm tra và duyệt yêu cầu trả hàng thuộc phạm vi thương hiệu của mình.

Đối với đơn hàng đã thanh toán (PAID) nhưng khách hàng hoặc nhân viên thực hiện hủy đơn, hệ thống tự động hoàn lại tồn kho, hoàn voucher (nếu đơn có áp dụng voucher) và khởi tạo yêu cầu hoàn tiền (ORDER_CANCEL).

Quản trị viên nền tảng (Admin) chịu trách nhiệm xác nhận giải ngân hoàn tiền (trạng thái SUCCESS) về tài khoản khách hàng sau khi yêu cầu được phê duyệt và đối soát hợp lệ.$$,
    'https://carevia.vn/policies/return-refund',
    'v1.0',
    'PUBLISHED',
    NOW(),
    NOW(),
    NOW()
),
(
    'POL-PAY-001',
    'Chính sách thanh toán ZaloPay và PayPal',
    'POLICY',
    $$Carevia hỗ trợ thanh toán trực tuyến qua ZaloPay và PayPal (môi trường sandbox).

Khi đơn hàng mới được tạo ở trạng thái PENDING_PAYMENT (chờ thanh toán), khách hàng cần hoàn tất thanh toán trong vòng 24 giờ. Sau 24 giờ chưa thanh toán, hệ thống tự động hủy đơn hàng và chuyển trạng thái thanh toán sang TIMEOUT.

Người dùng không thể tạo giao dịch thanh toán ZaloPay mới cho đơn hàng đã quá hạn 24 giờ hoặc không còn ở trạng thái PENDING_PAYMENT. Nếu cần mua lại sản phẩm, vui lòng tạo đơn hàng mới hoặc liên hệ nhân viên hỗ trợ qua mục Chat.$$,
    'https://carevia.vn/policies/payment',
    'v1.0',
    'PUBLISHED',
    NOW(),
    NOW(),
    NOW()
),
(
    'POL-BOOKING-001',
    'Quy định đặt lịch và hủy lịch trải nghiệm thiết bị',
    'POLICY',
    $$Khách hàng có thể đặt lịch trải nghiệm thiết bị chăm sóc da theo các khung giờ còn trống (session OPEN) trực tiếp trên Carevia Web hoặc Mobile App.

Mỗi khung giờ trải nghiệm hiển thị chi nhánh, thời gian bắt đầu, thời gian kết thúc và số chỗ còn trống. Khách hàng vui lòng có mặt trước giờ hẹn 10 phút để nhân viên chuẩn bị thiết bị và vệ sinh dụng cụ.

Nếu muốn hủy lịch hẹn, khách hàng có thể thực hiện trên mục Lịch hẹn của tài khoản hoặc yêu cầu hỗ trợ hủy qua chatbot (hệ thống luôn yêu cầu bước xác nhận trước khi hủy) hoặc liên hệ trực tiếp nhân viên thương hiệu.$$,
    'https://carevia.vn/policies/booking',
    'v1.0',
    'PUBLISHED',
    NOW(),
    NOW(),
    NOW()
),
(
    'POL-WARRANTY-001',
    'Chính sách bảo hành thiết bị chăm sóc da Carevia',
    'POLICY',
    $$Tất cả thiết bị chăm sóc da phân phối chính hãng trên sàn thương mại điện tử đa thương hiệu Carevia được áp dụng chính sách bảo hành theo quy định của từng thương hiệu.

Khách hàng cần giữ mã đơn hàng Carevia và hóa đơn điện tử để đối chiếu thông tin bảo hành. Trường hợp thiết bị gặp lỗi kỹ thuật từ nhà sản xuất trong thời gian đầu sau khi nhận hàng (7 ngày đầu với đơn COMPLETED), khách hàng có thể mở yêu cầu trả hàng/hỗ trợ hoặc nhắn tin trực tiếp cho nhân viên thương hiệu qua tính năng Chat thời gian thực.

Bảo hành không áp dụng đối với hư hỏng do rơi vỡ, ngấm nước vượt chuẩn chống nước của nhà sản xuất, tự ý tháo lắp hoặc sử dụng sai điện áp khuyến nghị.$$,
    'https://carevia.vn/policies/warranty',
    'v1.0',
    'PUBLISHED',
    NOW(),
    NOW(),
    NOW()
),
(
    'GUIDE-DEVICE-001',
    'Hướng dẫn sử dụng và vệ sinh thiết bị chăm sóc da an toàn',
    'DEVICE_GUIDE',
    $$Trước khi sử dụng bất kỳ thiết bị chăm sóc da nào, hãy làm sạch vùng da cần chăm sóc và đọc kỹ hướng dẫn của thương hiệu đính kèm theo sản phẩm.

Bắt đầu ở mức cường độ thấp nhất để kiểm tra độ thích ứng của da, đặc biệt đối với da nhạy cảm. Không sử dụng thiết bị lên vùng da đang có vết thương hở, viêm nhiễm nặng hoặc đang kích ứng cấp tính.

Sau mỗi lần sử dụng, vệ sinh đầu tiếp xúc bằng khăn mềm sạch và dung dịch phù hợp theo khuyến nghị của nhà sản xuất, để khô tự nhiên ở nơi thoáng mát và sạc pin đúng bộ sạc đi kèm.

Lưu ý an toàn: Trợ lý AI Carevia không thay thế chuyên gia y tế hoặc bác sĩ da liễu. Nếu bạn gặp tình trạng bệnh lý da nghiêm trọng hoặc phản ứng bất thường khi sử dụng thiết bị, hãy ngừng dùng và tham khảo ý kiến bác sĩ chuyên khoa.$$,
    'https://carevia.vn/guides/safe-device-usage',
    'v1.0',
    'PUBLISHED',
    NOW(),
    NOW(),
    NOW()
),
(
    'FAQ-CAREVIA-001',
    'Câu hỏi thường gặp về nền tảng Carevia và hỗ trợ khách hàng',
    'FAQ',
    $$Carevia là nền tảng thương mại điện tử và đặt lịch trải nghiệm thiết bị chăm sóc da đa thương hiệu (multi-brand), hoạt động trên cả Web (Next.js) và Mobile App (Expo).

Khách hàng có thể tìm kiếm thiết bị, lọc theo thương hiệu/giá/loại da, xem gợi ý thiết bị bằng thuật toán Fuzzy TOPSIS, mua hàng và thanh toán qua ZaloPay, đặt lịch trải nghiệm trực tiếp, đánh giá sản phẩm và theo dõi yêu cầu hoàn tiền.

Khi cần tư vấn chuyên sâu về thiết bị cụ thể, đơn hàng hoặc chính sách thương hiệu, khách hàng có thể mở tính năng Chat thời gian thực để trao đổi trực tiếp với nhân viên thương hiệu (Brand Staff) hoặc liên hệ bộ phận chăm sóc khách hàng Carevia.$$,
    'https://carevia.vn/faq',
    'v1.0',
    'PUBLISHED',
    NOW(),
    NOW(),
    NOW()
)
ON CONFLICT (document_code) DO NOTHING;
