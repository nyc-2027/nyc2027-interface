# Impactor Challenge — vận hành

## Phạm vi bản này

- `/challenge` và `/en/challenge`: tự đăng ký bằng họ tên, Chapter, **một** email hoặc số điện thoại và mật khẩu (8–128 ký tự). Không OTP, không xác minh liên hệ, không đối chiếu đơn hay thanh toán.
- `/admin/game`: dùng tài khoản quản trị hiện tại trong `ADMIN_EMAILS`. Bản đơn giản này chỉ có người chơi và admin; chưa cấp tài khoản Staff với vai trò giới hạn riêng. Không đưa tài khoản admin cho cộng tác viên chưa được phép quản trị đầy đủ.
- Mỗi tài khoản có Passport, QR ngắn hạn, lịch sử điểm, kết nối, bảng cá nhân và Chapter. Tên/Chapter/điểm công khai **trong khu vực người chơi đã đăng nhập**; liên hệ và ảnh không công khai.
- Vẫn cần BTC xác nhận có mặt để làm nhiệm vụ. Check-in miễn phí của game không thay thế vé sự kiện.
- 50 XP kích hoạt đến `2027-01-14 23:59:59+07` + 500 XP thường + 200 XP Legendary = **750 XP**. Không còn CAP01/CAP02/CAP03 hoặc bảng Chapter theo thanh toán sớm. CAP ghi đúng một lần khi tạo tài khoản trước hạn.
- Chưa có xác thực danh tính liên hệ nên một người có thể tự tạo nhiều tài khoản bằng liên hệ khác nhau. BTC rà soát trước trao giải; không coi QR là bằng chứng vị trí tuyệt đối.

## Cài đặt

1. Cài dependency bằng pnpm như dự án hiện tại.
2. Giữ config Supabase hiện có: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, tài khoản admin và `ADMIN_EMAILS`. Không cần khóa OTP/email/SMS riêng cho game.
3. Chạy `pnpm db:info`, sau đó **`pnpm db:migrate`** trên database dự kiến. Migration `V6__impactor_challenge.sql` tạo các bảng `game_*`, RPC, bucket private `game-media`. Không sửa V1–V5. Trước khi migrate cần kiểm tra V6 chưa được dùng cho thay đổi khác.
4. Deploy và mở `/challenge`. Tạo tài khoản thử, đăng xuất/đăng nhập; kiểm tra `/admin/game` thấy người chơi, check-in và Passport phản ánh đúng.

Migration được kiểm thử trên PostgreSQL riêng; **không tự chạy vào Supabase thật trong quá trình phát triển**.

## Chuẩn bị trước sự kiện

1. Chốt thể lệ 750 XP và lịch với BTC. Tài liệu V5 cũ đặt nhậm chức/Gala ngày 17, website hiện đặt ngày 16; I02 seed theo website ngày 16. Tất cả nhiệm vụ ban đầu LOCKED, chưa có giờ mở; ngân hàng câu hỏi được bổ sung ở V7.
2. Migration V7 bổ sung sẵn 10 câu song ngữ cho A01 và 10 câu cho A02; xem [ngân hàng câu hỏi và nguồn](impactor-quiz-bank.md). BTC có thể xem trong trang quản trị và thêm câu trước khi có lượt thi. Đáp án chỉ ở server; mỗi lượt bốc 5 câu, đảo câu và đáp án. Sau khi quiz có lượt thi, không sửa ngân hàng để giữ công bằng. V7 bỏ qua quiz đã có lượt thi hoặc game đã chốt kết quả, không ghi đè điểm.
3. Tại Nhiệm vụ & QR: chọn I01/I02/P01 để lấy **QR cố định không hết hạn**, tải SVG để in. Mỗi nhiệm vụ có mã riêng, mở lại admin vẫn nhận cùng mã. Từ V11, không bắt buộc đặt giờ; để trống cả thời gian và chọn ACTIVE để quét lần đầu nhận đủ điểm tối đa. LOCKED/PAUSED/CLOSED vẫn chặn nhận điểm, mở lại giữ nguyên QR và không cộng lặp. Nếu đặt giờ mở/đóng, chỉ nhận trong khung đó; nếu đặt giờ bắt đầu, giữ luật điểm sớm/trễ. Giờ nhập là UTC+7. QR cá nhân vẫn tự làm mới và có hạn. Migration không tự xóa lịch hoặc mở nhiệm vụ đang khóa.
4. Chỉnh mô tả C02 theo Chain cụ thể và T02 theo nhân sự/chức danh đã chốt. T02 được ẩn tên/mô tả khi khóa hoặc chưa đến giờ mở.
5. Diễn tập bằng điện thoại iOS/Android trên HTTPS. Nếu Zalo/Facebook chặn camera, mở Safari/Chrome; có ô dán link/mã QR dự phòng.

## Quy tắc chấm điểm

| Mã | Điểm | Cách nhận |
|---|---:|---|
| I01/I02 | 30/mục | Quét QR hội trường: sớm ≥15 phút 30; ≥5 phút 25; trước giờ 20; từ giờ bắt đầu 0. Chỉ lần đầu. |
| M01 | 75 | Mỗi người khác Chapter hợp lệ 25 XP, tối đa 3. Quét ghi cho cả hai. |
| M02 | 75 | 15 XP/Chapter khác nhau, tối đa 5. Vẫn tiếp tục quét sau khi đủ M01. |
| P01 | 30 | Quét trước hoặc đúng giờ quay lại BTC cấu hình. |
| P02 | 30 | Chọn cảm xúc 10, chia sẻ ≥20 ký tự thêm 20. Gửi một lần. |
| A01/A02 | 50/mục | 5 câu/60 giây, đúng 8 XP/câu. Đúng hết: thưởng 10/6/3 theo mốc 20/40/60 giây. |
| C01 | 50 | Ảnh hợp lệ 20, caption ≥30 ký tự 15, đủ 4 hashtag 15. Tự cộng theo hình thức; BTC có thể bác ảnh và trừ bằng giao dịch bù. |
| T01 | 80 | Lĩnh vực 30, ý tưởng ≥30 ký tự thêm 50. Gửi một lần; có checkbox đồng ý chia sẻ. |
| C02/T02 | 80/120 | Ảnh chờ duyệt hoặc Staff xác nhận trực tiếp. Duyệt + Staff trùng không cộng lại. |

Các mục Junior/Senator/Khách không được coi là Chapter để tính kết nối xuyên Chapter hoặc bảng Chapter. Người chọn các mục này vẫn có Passport và các nhiệm vụ khác. BTC cần công bố rõ đối tượng tham gia phần kết nối trước khi mở game; nếu có Chapter quốc tế cần bổ sung danh sách chuẩn trước khi vận hành.

Ảnh JPG/PNG/WebP tối đa 5 MB, tối đa 24 triệu pixel, được đổi về JPEG, thu nhỏ và bỏ metadata. Không lưu ảnh vào git hoặc thư mục public. Nộp ảnh là đồng ý cho BTC xử lý phục vụ game, không mặc định đồng ý truyền thông.

## Tại sự kiện

- BTC quét QR cá nhân hoặc tìm người chơi rồi xác nhận có mặt. Không check-in từ xa thay cho người chưa có mặt.
- Quét kết nối cần cả hai đã check-in, khác Chapter, mã còn hạn và ít nhất một nhiệm vụ Meet đang mở. Tự quét/cùng Chapter/cặp đã ghi không tạo điểm lặp.
- Migration V10 bổ sung phản hồi quét gồm XP vừa cộng, tổng điểm và lý do nếu không cộng: đã ghi nhận, quá giờ hoặc không có tiến độ mới ở nhiệm vụ đang mở (đã đủ lượt/Chapter đã có). Giao diện hiển thị đúng kết quả server, cập nhật Passport và bảng xếp hạng ngay sau thao tác. Luật cộng điểm và điểm cũ được giữ nguyên. QR hội trường thuộc nhiệm vụ được mã hóa trong QR, không nhất thiết là nhiệm vụ người chơi đang mở; kết quả hiển thị tên nhiệm vụ thực tế.
- Các tab người chơi/BTC có chuyển cảnh ra–vào và hỗ trợ giảm chuyển động. Phần chọn ảnh của C01/C02/T02 có preview, nút bỏ ảnh và kiểm tra JPG/PNG/WebP tối đa 5 MB; preview chỉ nằm trên trình duyệt, chưa gửi server cho đến khi bấm gửi.
- Tab người chơi và admin được lưu qua query `tab` (ví dụ `/challenge?tab=ranking`, `/admin/game?tab=tasks`), hỗ trợ reload và Back/Forward, giữ locale và các tham số QR. Tab không hợp lệ quay về tab mặc định. Skeleton được dùng khi tải dữ liệu lần đầu, QR và bảng xếp hạng; cập nhật nền không xóa nội dung đang xem. Các giải thích dài/lặp về QR trong admin đã được rút gọn.
- Từng nhiệm vụ có deep link `?tab=tasks&challenge=A01` (tương tự các mã còn lại). Reload giữ đúng nhiệm vụ; Back từ nhiệm vụ mở qua danh sách hoặc lối tắt Passport sẽ về danh sách. Hoàn thành có nút Về danh sách nhiệm vụ. Đổi tab xóa tham số chi tiết để không mở nhầm game khi trở lại.
- Quiz chọn đáp án tức thời trên máy, không gọi API theo từng lựa chọn. Bấm **Nộp bài** mới gửi toàn bộ đáp án và chấm điểm trong một transaction (migration V9). Nháp được lưu trong sessionStorage của trình duyệt theo nhiệm vụ và deadline; không đồng bộ qua thiết bị. Thoát/tải lại không reset đồng hồ; mở lại dùng deadline gốc. Cần nộp trước khi hết 60 giây: đáp án chỉ ở bản nháp, chưa tới server khi hết hạn, không được tính. Khi hết giờ giao diện thử đóng bài; nếu mất mạng có nút nộp lại. Mất phản hồi có thể gửi lại an toàn, không cộng điểm hai lần. Lượt bỏ dở vẫn được chấm theo các đáp án server đã nhận khi người chơi/BTC tải trạng thái.
- Legendary: mở nhiệm vụ đúng giờ, duyệt ảnh hoặc chọn nhiều đại biểu có mặt để xác nhận tại Photo Station. Mỗi người cần có tài khoản và check-in riêng. Không bắt buộc mỗi người một ảnh khác nhau.
- Ảnh REJECTED được gửi lại khi nhiệm vụ vẫn mở; xem lý do trước khi gửi lại. Ảnh PENDING chưa có điểm.
- Khi có sự cố chung, tạm dừng và gia hạn các nhiệm vụ; đồng hồ quiz đang chạy vẫn theo deadline cũ, không tự kéo dài. BTC có thể cấp lại lượt theo từng tài khoản với lý do khi đã xác nhận lỗi hệ thống.
- Khóa tài khoản sẽ thu hồi toàn bộ phiên. Khôi phục mật khẩu chỉ qua BTC sau kiểm tra thủ công; không có gửi mật khẩu tự động qua liên hệ chưa xác minh. Mật khẩu mới giao trực tiếp, không lưu trong audit.

## Chốt kết quả

1. Đóng nhiệm vụ trước trao giải theo thời gian BTC công bố.
2. Duyệt hết ảnh chờ; xử lý bài quiz đang làm (đợi hết giờ hoặc xử lý lượt lỗi).
3. Rà soát tài khoản trùng/bất thường, không tự kết luận gian lận. Mọi điều chỉnh cần lý do và có sổ cộng/trừ; không xóa giao dịch cũ.
4. Chốt kết quả. Snapshot chỉ lấy người đã check-in, không bị khóa; đóng băng cả cá nhân và tổng Chapter.
5. Hòa điểm theo tổng điểm → điểm sự kiện → Meet → số câu đúng → thời gian quiz; vẫn bằng thì đồng hạng. Báo cáo có số câu/thời gian và kết nối để BTC xét Super Connector/Fast Thinker theo tiêu chí đã công bố. Bản này không tự tuyên bố người thắng giải phụ.
6. Xuất Excel game, lưu biên bản kết quả. Mở lại cần lý do, có audit và chuyển game sang tạm dừng để kiểm tra.

## Kiểm thử

- `pnpm typecheck`, `pnpm test`, `pnpm build`.
- `tests/game-database.sql`: chạy bằng psql **trên DB kiểm thử riêng sau V6**, fixtures nằm trong BEGIN/ROLLBACK. Kiểm tra check-in gate, hai chiều/chống trùng kết nối, quiz và deadline, duyệt Legendary/chống trùng, thu hồi điểm, QR, quyền DB và chốt kết quả.
- `tests/game-quiz-bank.sql`: chạy trên DB kiểm thử trống sau V6 + V7; kiểm tra đủ 20 câu, bốn lựa chọn khác nhau, bốc 5 câu, ẩn đáp án, chống seed trùng và không thay đổi quiz đã có lượt thi/game đã chốt.
- `tests/game-quiz-submit.sql`: chạy sau V6 + V7 + V9 trên DB riêng; kiểm tra nộp toàn bộ đáp án, từ chối đáp án giả, không chấm đáp án quá hạn và không cộng điểm khi nộp lại. Chạy `pnpm db:migrate` để cài V9 trước khi dùng giao diện quiz mới.
- `tests/game-scan.sql`: chạy sau V6 + V10 trên DB riêng; kiểm tra delta 40 XP khi kết nối mới, 0 XP khi quét trùng/Chapter đã có, 0 XP khi trễ và 30 XP khi đến sớm. Chạy `pnpm db:migrate` để áp dụng V10 trước khi dùng phản hồi QR mới.
- `tests/game-hall-qr.sql`: chạy sau V6 + V10 + V11 trên DB riêng; kiểm tra QR cố định qua nhiều lần lấy, mã riêng từng nhiệm vụ, ACTIVE không bắt buộc giờ, điểm tối đa đúng một lần, CLOSED chặn quét và QR cá nhân vẫn hết hạn. Chạy `pnpm db:migrate` để cài V11 trước khi lấy QR để in.
- Chưa kiểm thử tải 500–1.000 người; cần diễn tập camera, mạng yếu và tải theo hạ tầng thực tế trước ngày diễn ra.
- Đặt chính sách lưu/xóa ảnh và liên hệ theo BTC sau sự kiện; bucket luôn private. Không public backup DB hoặc file Excel có liên hệ.
