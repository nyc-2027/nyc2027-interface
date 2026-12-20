# Ngân hàng câu hỏi Impactor Challenge

Bản đầu tiên: **20 câu**, mỗi quiz 10 câu, mức độ dễ–vừa để phù hợp 5 câu/60 giây. Câu hỏi và lựa chọn hiển thị song ngữ Việt–Anh. Mỗi lượt bốc ngẫu nhiên 5 câu, đảo thứ tự câu và lựa chọn; đáp án đúng được chấm ở server.

## Áp dụng

- Chạy `pnpm db:info`, sau đó `pnpm db:migrate` để áp dụng `V7__impactor_quiz_bank.sql` sau V6.
- Vào `/admin/game` → ngân hàng câu hỏi để xem câu và đáp án. Các câu seed đã có `published=true`, nhưng migration **không mở nhiệm vụ**, không đổi giờ hoặc trạng thái đang có. Với cài đặt mới, A01/A02 vẫn LOCKED cho đến khi BTC mở.
- Quiz đã có lượt thi sẽ được bỏ qua và ghi NOTICE khi migrate; quiz còn lại vẫn được thêm câu. Nếu đã chốt kết quả thì bỏ qua toàn bộ. Không xóa lượt thi hoặc ghi đè điểm để nạp lại câu hỏi.
- Các câu BTC nhập trước đó được giữ lại; 10 câu mới mỗi phần được thêm vào ngân hàng hiện có. UUID ổn định giúp chạy lại SQL không nhân đôi câu seed.
- Đây là tài liệu **nội bộ BTC**, có đáp án; không đưa vào context chatbot, thư mục public hoặc tài liệu gửi người chơi.

## A01 — JCI in 60 Seconds

| Mã | Nội dung | Đáp án | Nguồn |
|---|---|---|---|
| A01-01 | Tên đầy đủ JCI | Junior Chamber International | [JCI](https://jci.cc/about/) |
| A01-02 | Người khởi xướng phong trào tiền thân | Henry Giessenbier Jr. | [Lịch sử JCI](https://jci.cc/about/history-legacy/) |
| A01-03 | Năm khởi nguồn phong trào | 1915 | Lịch sử JCI |
| A01-04 | Thành phố khởi nguồn | St. Louis, Hoa Kỳ | Lịch sử JCI |
| A01-05 | Độ tuổi hội viên thông thường | 18–40 | [JCI Learning](https://lms.jci.cc/about-us) |
| A01-06 | Trọng tâm sứ mệnh | Phát triển lãnh đạo trẻ, tạo thay đổi tích cực | JCI |
| A01-07 | Trọng tâm tầm nhìn | Mạng lưới lãnh đạo trẻ toàn cầu | JCI |
| A01-08 | Số lĩnh vực phát triển chính | 4 | JCI |
| A01-09 | Một lĩnh vực phát triển | Hợp tác quốc tế | JCI |
| A01-10 | Thông điệp NYC 2027 | Leading for Impact | Nội dung chương trình do BTC cung cấp |

Lưu ý: câu năm 1915 hỏi **khởi nguồn phong trào**, tránh nhầm với mốc thành lập tổ chức quốc tế. Bốn lĩnh vực được đối chiếu trên website JCI: phát triển cá nhân, kinh doanh và khởi nghiệp, hợp tác quốc tế, tác động cộng đồng.

## A02 — Heritage Mystery

| Mã | Nội dung | Đáp án | Nguồn |
|---|---|---|---|
| A02-01 | Năm UNESCO ghi danh Tràng An | 2014 | [UNESCO](https://whc.unesco.org/en/list/1438/) |
| A02-02 | Loại Di sản Thế giới | Hỗn hợp văn hóa và thiên nhiên | UNESCO |
| A02-03 | Địa hình đặc trưng | Núi đá vôi, thung lũng ngập nước | UNESCO |
| A02-04 | Ý nghĩa tên Tam Cốc | Ba hang động | [Du lịch Ninh Bình](https://dulichninhbinh.com.vn/en/index.php/item/1776) |
| A02-05 | Dòng sông tuyến thuyền Tam Cốc | Ngô Đồng | Du lịch Ninh Bình |
| A02-06 | Vườn quốc gia đầu tiên của Việt Nam | Cúc Phương | [Vietnam Tourism](https://vietnam.travel/things-to-do/ninh-binh-an-oasis-nature-lovers/) |
| A02-07 | Điểm nhìn xuống Tam Cốc | Hang Múa | [Du lịch Ninh Bình — Hang Múa](https://dulichninhbinh.com.vn/en/item/1781) |
| A02-08 | Cố đô trong quần thể Tràng An | Hoa Lư | UNESCO |
| A02-09 | Trải nghiệm sông nước Tràng An | Đi thuyền có người chèo | [Vietnam Tourism — boat tours](https://vietnam.travel/things-to-do/guide-boat-tours-ninh-binh/) |
| A02-10 | Ba hang của Tam Cốc | Cả, Hai, Ba | Du lịch Ninh Bình |

Nguồn được kiểm tra ngày 17/12/2026 và đối chiếu lại ngày 19/12/2026 trên JCI, UNESCO, Vietnam Tourism và Trung tâm Thông tin Xúc tiến Du lịch/Sở Du lịch Ninh Bình. A01-10 dùng thông điệp chương trình chính thức do BTC cung cấp. Tránh câu hỏi về giá vé, địa giới hành chính hoặc giờ mở cửa có thể thay đổi. Nội dung đầy đủ và bốn lựa chọn nằm trong migration V7; bảng này giúp BTC rà soát nhanh đáp án. Số lượng seed là 10 câu/chủ đề, tổng 20 câu song ngữ; số lượng thực tế trên DB có thể khác nếu BTC thêm câu hoặc V7 bỏ qua quiz đã có lượt thi.
