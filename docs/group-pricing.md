# Giá đoàn và Early Impactor

- Đăng ký trong nước, đi theo đoàn từ 20 vé: combo Culture Night + Gala Night 1.850.000đ/người cho vé thường, áp dụng Member và Non-member. Vé lẻ, dịch vụ và gói USD giữ nguyên.
- `earlyImpactorCount` là số nguyên từ 0 đến tổng số vé. Người Early giữ combo 1.800.000đ, Culture 850.000đ, Gala 950.000đ; các vé còn lại theo giá thường/ưu đãi đoàn. Khấu trừ 699.000đ × số người Early, tổng tối thiểu 0đ.
- Ví dụ 20 vé combo, 2 Early: 2 × 1.800.000 + 18 × 1.850.000 − 2 × 699.000 = 35.502.000đ, chưa gồm dịch vụ.
- Máy chủ tính lại giá và số tiền QR; số tiền phía client không được tin cậy. Form dùng chung `programPricing`/`calculateTotal` với máy chủ.
- Lưu số người Early trong `order_data` JSON, không cần migration. Admin, email, Excel và Sheets (cột Early Impactor hiện tại) hiển thị số người và tổng khấu trừ. Không thay đổi số tiền của đơn đã lưu.
- Đơn cũ chỉ có boolean Early tiếp tục được đọc là một khoản cọc 699.000đ. API tương thích payload cũ chưa có số người; form mới luôn gửi số người rõ ràng.
- Pikalong dùng cùng giá đoàn; khi khách nêu số người Early thì tính theo số đó. Tiền cọc cụ thể được ưu tiên thay vì trừ Early thêm lần nữa.

Giá Impactor cập nhật theo ảnh BTC ngày 28/12/2026: combo 2.200.000đ Member / 2.300.000đ Non-member; Culture Night 1.100.000đ / 1.150.000đ; Gala Night 1.300.000đ / 1.350.000đ. Chỉ thay giá vé lẻ Impactor vì combo đã đúng. Giữ mốc chuyển hạng 26/12/2026 đã chốt, giá Priority/Early và ưu đãi đoàn từ 20 người. Không tính lại các đơn đã lưu.
