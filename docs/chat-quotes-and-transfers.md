# Chapter, lịch xe và báo giá Pikalong

- `src/lib/chapters.ts`: thứ tự Chapter do BTC cung cấp, không tự suy diễn ngày thành lập còn thiếu/mâu thuẫn. Giữ giá trị `JCI Khánh Hoà` đang dùng trong các đơn cũ; Junior/Senator đặt cuối. Form VI và đăng ký game dùng combobox có tìm không dấu, bàn phím mũi tên/Enter/Escape, bắt buộc chọn giá trị trong danh sách.
- `src/lib/transfers.ts`: đủ 8 dòng theo thông báo BTC. Đây là **khung giờ khuyến nghị**, không tự diễn giải thành giá vé hoặc giờ máy bay. Form VI (sau khi chọn xe) và EN cho chọn tối đa một chuyến đi ngày 15/01 và một chuyến về ngày 17/01, hoặc tự di chuyển/chọn sau. Lựa chọn áp dụng cả đơn, không thay đổi giá. Máy chủ kiểm tra mã chuyến và chiều, lưu `order_data.transfers` trong JSON hiện có (không cần migration). Chi tiết đơn admin, email, Excel và Sheets (cột Dịch vụ đã chọn) đều hiển thị lịch đã chọn; đơn cũ không có trường này vẫn tương thích.
- Bot dùng cùng lịch xe, thay cho thông tin xe Hà Nội khởi hành 09:00 cũ.

## Báo giá

Gemini trả về ý định báo giá có cấu trúc (`status=quote`) trong cùng request hiện có. `src/lib/chat-quote.ts` kiểm tra dịch vụ/số lượng/đơn vị và tự tính bằng bảng giá hiện tại. Không dùng đơn giá hoặc tổng do AI đề xuất. Không gọi thêm model, không dùng công cụ thực thi biểu thức do AI sinh.

- Vé theo người; khách sạn theo người, một phòng twin tương đương hai người. Villa theo căn; nếu nhập theo người thì làm tròn lên mỗi 8 người, nhắc điều kiện đoàn tối thiểu 8 người.
- Dùng giá từng loại vé theo ngày hiện tại. Không tự thay hai vé lẻ bằng combo. Welcome Night được hiểu là Culture Night.
- Khi chưa rõ Member/Non-member, chỉ hỏi khách xác nhận trước, không hiển thị bảng giá hay kết quả tạm tính (cả VND và USD). Giữ các dịch vụ/số lượng/cọc từ lịch sử USER để tính sau khi khách trả lời; không suy đoán từ ngôn ngữ hay đăng ký Early Impactor.
- Khoản cọc do khách nêu được trừ một lần cho cả đơn, không nhân số vé và không đồng thời khấu trừ Early Impactor thêm lần nữa. Chỉ là dự toán, không xác nhận BTC đã nhận tiền, không tra cứu đơn cũ hoặc suy diễn chính sách hoàn phần dư.
- Khi khách xác nhận đã đăng ký Early Impactor nhưng không nêu số cọc, `earlyImpactor=true` cho máy chủ khấu trừ 699.000đ một lần trên đơn VND. Nếu có số cọc cụ thể thì dùng số đó thay thế, không cộng thêm 699.000đ. Tổng còn lại tối thiểu 0đ. Gói USD không tự khấu trừ tiền VND; hỏi thông tin về Early Impactor đơn thuần không kích hoạt khoản khấu trừ.
- Xe một chiều **chưa có giá**; không chia đôi giá khứ hồi. Bot vẫn tính các phần có giá và ghi rõ còn thiếu khoản nào. Các dịch vụ ngoài danh mục hoặc chưa công bố không được tự tạo giá.
- Package quốc tế tính USD theo bảng giá USD; không tự đổi đơn giá nội địa sang USD.
- Các báo giá Việt/Anh được định dạng ở server theo ngôn ngữ model trích xuất từ câu hỏi mới nhất, không theo locale trang. Trích xuất có thể cần khách xác nhận lại nếu cách mô tả mơ hồ; không coi đó là đơn đặt chỗ.

Quy tắc đoàn mới nhất trong [group-pricing.md](group-pricing.md): đến hết 31/12/2026, combo thường cho đoàn từ 10 người là 1.950.000đ và từ 20 người là 1.850.000đ/người; từ 01/01/2027 lần lượt là 2.100.000đ và 2.000.000đ/người (giờ Việt Nam). Nếu nêu rõ số người Early thì chỉ các vé đó giữ giá Early và khấu trừ 699.000đ/người. Khoản cọc cụ thể vẫn được ưu tiên để tránh trừ trùng.

Mốc đoàn tính theo tổng người của các loại vé, nên 10 combo + 5 Culture + 5 Gala hưởng mốc 20 cho mọi dòng. Culture lẻ/Gala lẻ luôn là 900.000đ/1.050.000đ cho đoàn 10 và 850.000đ/1.000.000đ cho đoàn 20, ở cả hai giai đoạn. Quote có thể ghi `groupSize` khi cùng người xuất hiện ở nhiều đêm để không đếm trùng. Mỗi dòng có `earlyQuantity` tùy chọn; nếu chỉ nêu tổng Early mà chưa chia theo loại vé, bot hỏi bổ sung thay vì áp dụng số Early lặp lại ở mọi dòng.

Ví dụ ảnh BTC: hai người, hai đêm khách sạn 15/16, hai vé Culture và hai vé Gala, cọc 699.000đ, xe một chiều. Tại mức giá hiện tại: phần đã biết còn 6.681.000đ (Member) hoặc 6.881.000đ (Non-member), **chưa gồm xe một chiều**. Đây là fixture kiểm thử, không phải đơn hoặc giao dịch thật.

Các test `tests/chat-quote.test.ts`, `tests/chapters-transfers.test.ts` kiểm tra ví dụ trên, phụ thu, đổi giai đoạn giá combo, đơn vị phòng/căn, dịch vụ chưa có giá, input sai và đủ 8 lịch xe. Không gửi API Gemini thật hoặc xác thực lịch xe/đặt chỗ trong các test này.
