# Giá đoàn và Early Impactor

- Ưu đãi combo hai đêm Culture Night + Gala Night cho đăng ký trong nước theo đoàn, áp dụng cùng mức giá cho Member và Non-member, tính theo tổng số vé của đoàn (bao gồm người Early).

| Thời điểm đăng ký (giờ Việt Nam) | Đoàn 10–19 người | Đoàn từ 20 người |
| --- | ---: | ---: |
| Đến hết 31/12/2026 | 1.950.000đ/người | 1.850.000đ/người |
| Từ 00:00 ngày 01/01/2027 | 2.100.000đ/người | 2.000.000đ/người |

- Mốc 10/20 tính theo tổng đoàn gồm người đi combo + Culture Night lẻ + Gala Night lẻ, không tính riêng từng loại. Dưới 10 người dùng giá vé theo hạng và đối tượng hiện hành.
Giá vé lẻ theo người (giờ Việt Nam):

| Thời điểm đăng ký | Đoàn | Culture Night | Gala Night |
| --- | --- | ---: | ---: |
| Đến hết 31/12/2026 | 10–19 người | 900.000đ | 1.050.000đ |
| Đến hết 31/12/2026 | Từ 20 người | 850.000đ | 1.000.000đ |
| Từ 01/01/2027 | 10–19 người | 1.000.000đ | 1.100.000đ |
| Từ 01/01/2027 | Từ 20 người | 950.000đ | 1.050.000đ |

- Đăng ký đoàn trong nước mở đến hết 05/01/2027; từ 00:00 ngày 06/01/2027 (UTC+7), form và API chặn tạo đơn đoàn mới. Đơn đã lưu vẫn thanh toán và đối soát được; đăng ký cá nhân và package quốc tế USD tiếp tục hoạt động.
- Dịch vụ mua thêm và gói USD không áp dụng ưu đãi vé đoàn.
- Ví dụ 10 combo + 5 Culture + 5 Gala là đoàn 20: đến hết 31/12/2026 tổng vé 27.750.000đ; từ 01/01/2027 là 30.000.000đ, chưa gồm dịch vụ/cọc.
- Form đoàn có ba ô số lượng vé và tổng số người trong đoàn. Tổng ba ô phải bằng tổng đoàn; có thể để cả ba bằng 0 để chỉ mua dịch vụ. Mỗi người thuộc đúng một loại vé, combo đã gồm cả hai đêm.
- `ticketCounts` lưu số vé `{combo,culture,gala}`; `earlyTicketCounts` lưu số người Early riêng cho mỗi loại. Mỗi số là nguyên không âm, Early không vượt số người của cùng loại. Đơn có nhiều loại và chỉ một phần Early phải chỉ rõ phân bổ; server không tự đoán.
- `earlyImpactorCount` là số nguyên từ 0 đến tổng số vé. Người Early giữ combo 1.800.000đ, Culture 850.000đ, Gala 950.000đ; các vé còn lại theo giá thường/ưu đãi đoàn. Khấu trừ 699.000đ × số người Early, tổng tối thiểu 0đ.
- Ví dụ 20 vé combo, 2 Early: đến hết 31/12/2026 là 2 × 1.800.000 + 18 × 1.850.000 − 2 × 699.000 = 35.502.000đ; từ 01/01/2027 là 38.202.000đ, chưa gồm dịch vụ.
- Máy chủ lấy một thời điểm tin cậy để tính hạng vé, ưu đãi đoàn, tổng tiền, thời gian tạo đơn và số tiền QR. Ngày hoặc tổng tiền do client gửi không quyết định giá. Form dùng chung `programPricing`/`calculateTotal` với máy chủ; tự cập nhật khi qua mốc đổi giá, lấy lại focus hoặc mở lại tab.
- Lưu số người Early trong `order_data` JSON, không cần migration. Admin, email, Excel và Sheets (cột Early Impactor hiện tại) hiển thị số người và tổng khấu trừ. Không thay đổi số tiền của đơn đã lưu.
- Phân bổ loại vé cũng nằm trong `order_data` JSON. Admin, email, màn thanh toán/thành công và cột Vé chương trình trong Excel/Sheets hiển thị đủ từng loại và số người. Đơn cũ chưa có `ticketCounts` vẫn dùng `programTicket` và `quantity` như trước.
- Đơn cũ chỉ có boolean Early tiếp tục được đọc là một khoản cọc 699.000đ. API tương thích payload cũ chưa có số người; form mới luôn gửi số người rõ ràng.
- Pikalong dùng cùng giá đoàn; khi khách nêu số người Early thì tính theo số đó. Tiền cọc cụ thể được ưu tiên thay vì trừ Early thêm lần nữa.

Giá Impactor cập nhật theo ảnh BTC ngày 28/12/2026: combo cá nhân/đoàn dưới 10 người 2.200.000đ Member / 2.300.000đ Non-member; Culture Night 1.100.000đ / 1.150.000đ; Gala Night 1.300.000đ / 1.350.000đ. Mốc chuyển hạng Priority/Impactor vẫn là 26/12/2026; mốc ưu đãi combo đoàn 01/01/2027 được tính độc lập. Không tính lại các đơn đã lưu và không cần migration database.

Kiểm tra: các mốc 9/10/19/20/21 người, thời điểm trước/sau nửa đêm 01/01/2027 (UTC+7), Member/Non-member, đơn phối hợp ba loại vé, Early theo từng loại, dịch vụ bổ sung, tiền QR, báo giá bot Việt–Anh và xuất báo cáo/email. Không tạo đơn thật hoặc gọi dịch vụ thanh toán khi chạy tests.
