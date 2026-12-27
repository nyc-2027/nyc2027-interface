# Tài liệu tour

Nguồn BTC cung cấp, đọc ngày 27/12/2026:

- Catalog: https://drive.google.com/file/d/1kAPr9zNG-eTklYFQAtjqGWWIjeg7_PHa/view?usp=drivesdk
- Nội dung gốc cho tư vấn: https://docs.google.com/document/d/1iciKwx2Btl4ir6IIQtGz0ypJFFwHINIg20LQ5mHL0qI/edit?usp=sharing

Catalog hiển thị song ngữ tại phần điểm đến trên landing, cuối agenda và cạnh chọn tour của form VI/EN. Link bảng tính giá nội bộ đã được gỡ khỏi giao diện, context và danh sách link cho phép của bot theo yêu cầu BTC. Giá tour cần liên hệ xác nhận; không tự cập nhật giá trong form.

`src/lib/tour-resources.ts` giữ link tập trung và phần kiến thức đã biên tập từ Google Docs. Chỉ bổ sung danh mục tuyến, thời lượng và loại trải nghiệm; không đưa phí hướng dẫn viên, giá vốn/lợi nhuận hoặc đề xuất đối tác vào context. Tài liệu gốc được dùng làm nguồn nội dung, không đặt thêm link nội bộ này trên giao diện khách.

Pikalong nhận snapshot kiến thức trong context hiện có, không tải Google Docs mỗi câu hỏi, không tự đồng bộ khi tài liệu thay đổi. Cập nhật phần biên tập khi BTC chốt thông tin mới. Danh mục tour tham khảo khác với lịch và giá đã mở bán của NYC 2027.

`safeChatLink` cho phép file catalog cụ thể, Zalo chính thức và các đường dẫn sự kiện đã biết. Không mở quyền cho toàn bộ Google Drive/Docs hoặc URL do AI tự tạo.
