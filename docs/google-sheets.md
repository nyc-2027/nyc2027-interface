# Đồng bộ đăng ký sang Google Sheets

Supabase là dữ liệu chính. Sheets là bản sao phục vụ BTC, không dùng để sửa ngược trạng thái thanh toán. Phạm vi gồm **đơn đăng ký sự kiện** và **đăng ký Culture Night** trên hai tab riêng, không gồm tài khoản game Impactor Challenge.

Nội dung chuyển khoản cho đơn mới là `NYC27 <Họ tên đầy đủ> <Số điện thoại>`, ví dụ `NYC27 DUONG MINH SON 0852187503`. Họ tên lấy đầy đủ, viết hoa không dấu; SĐT bỏ dấu cách và ký tự phân cách, giữ số 0 đầu. QR, email và Sheets đều dùng `payment_data.transferContent` đã lưu. Đơn cũ giữ nội dung ban đầu, không tự viết lại khi gửi nhắc hoặc đồng bộ. Mã đơn vẫn là khóa đồng bộ duy nhất.

## Cấu hình một lần

1. Tạo Google Cloud project, bật **Google Sheets API**, tạo **Service Account** và tạo khóa JSON cho tài khoản đó. Xem [hướng dẫn Google về service account](https://developers.google.com/identity/protocols/oauth2/service-account).
2. Tạo Google Spreadsheet riêng cho dữ liệu đăng ký. Chia sẻ **Editor** cho `client_email` trong JSON. Không bật chế độ công khai, không cần ủy quyền toàn domain.
3. Điền các biến server trong `.env` / cấu hình hosting (mẫu có trong `.env.example`):

```dotenv
GOOGLE_SHEETS_ID=ID_GIUA_D_VA_EDIT_TRONG_URL_SHEET
GOOGLE_SHEETS_TAB=Registrations
GOOGLE_SHEETS_CULTURE_TAB=CultureNight
GOOGLE_SERVICE_ACCOUNT_EMAIL=nyc-sheets@YOUR_PROJECT.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY\n-----END PRIVATE KEY-----\n"
SHEETS_SYNC_SECRET=CHUOI_NGAU_NHIEN_DAI_RIENG_CHO_CRON
```

Lấy `GOOGLE_PRIVATE_KEY` từ trường `private_key` của khóa JSON. Hỗ trợ xuống dòng thật hoặc chuỗi `\n`; không đưa khóa lên git hay dùng tiền tố `NEXT_PUBLIC_`. Sau khi đổi biến, khởi động lại/deploy lại ứng dụng.

4. Chạy `pnpm db:info`, `pnpm db:migrate` để áp dụng **V8__google_sheets_sync.sql**. Migration tạo hàng đợi và đưa toàn bộ đơn cũ vào hàng đợi, chưa gửi dữ liệu cho Google.
5. Vào `/admin` → **Google Sheets** → **Đồng bộ tất cả Google Sheets**. Tab chưa có sẽ được tự tạo. Nếu tab đã có, dùng tab trống hoặc đúng cấu trúc mẫu; hệ thống từ chối ghi khi tiêu đề không đúng hoặc mã đơn bị trùng.

## Luồng đồng bộ

- Trigger database ghi hàng đợi cùng transaction khi tạo đơn, thay thông tin, báo chuyển khoản hoặc admin xác nhận thanh toán. Google lỗi không làm mất đăng ký.
- Sau khi API đăng ký/báo chuyển khoản/xác nhận trả kết quả, Next `after()` thử xử lý một lô tối đa 50 đơn. Khi chưa có cấu hình Google, chỉ giữ hàng đợi.
- Nút **Đồng bộ tất cả** nạp lại toàn bộ đơn từ DB rồi xử lý từng lô; không áp dụng bộ lọc danh sách. Nút **Đồng bộ đơn đang chờ** chỉ xử lý các thay đổi chưa ghi thành công. Có thể dừng sau lô hiện tại và tiếp tục sau.
- Worker có lease trong DB để tránh hai máy chủ cùng thêm dòng. Mỗi lô đọc cột mã đơn, cập nhật mã đã có hoặc thêm mã mới, ghi nhiều range bằng [Sheets values.batchUpdate](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchUpdate).
- Ghi chế độ `RAW`: giữ số 0 đầu SĐT, nội dung người dùng không được thực thi thành công thức. Chỉ đánh dấu đồng bộ sau khi Google trả thành công. Thay đổi đơn trong lúc đang gửi vẫn còn chờ cho lô tiếp theo.
- Nếu ghi xong nhưng mất phản hồi, lần sau đọc lại mã đơn và cập nhật đúng dòng; không chủ động append lại một cách mù quáng. Nếu tiến trình bị tắt, lease hết hạn sau 180 giây để tiến trình khác tiếp tục.
- Trạng thái trên Sheet lấy từ cột `registrations.status` hiện tại, không lấy giá trị snapshot trong `order_data`.

## Tự động thử lại khi không có đăng ký mới

Thiết lập scheduler của hosting hoặc Supabase Cron gọi **POST** mỗi 5 phút:

```http
POST https://nyc2027.jci.vn/api/sheets-dispatch
Authorization: Bearer <SHEETS_SYNC_SECRET>
```

Mỗi lần tối đa 50 đơn, có thể trả `busy: true` nếu tiến trình khác đang chạy. Endpoint chỉ nhận secret, không nhận danh sách người đăng ký từ bên ngoài. **Chưa cấu hình scheduler thực tế trong quá trình phát triển**; nếu không có cron, dùng nút admin hoặc lần ghi đăng ký tiếp theo để thử lại.

## Cột và quy tắc sử dụng Sheet

23 cột A–W gồm mã đơn, thời gian, họ tên, email, SĐT, Chapter, quốc gia, hình thức, số vé, vé chương trình, dịch vụ, Handicap, giá trị đơn, loại tiền, số tiền chuyển VND, nội dung chuyển khoản, trạng thái, có/không ảnh chuyển khoản, ghi chú, đối tượng, thời gian báo chuyển khoản, Early Impactor và khấu trừ Early Impactor (VND). Khấu trừ theo main là 699.000đ/đơn, không nhân số vé và không trừ lần nữa vào tổng tiền đã lưu. Đơn cũ thiếu trường này được hiển thị Không / 0. Dịch vụ EN có Pickleball và After party; vé không tham gia Culture Night/Gala Night được giữ đúng tên. Không xuất access token, khóa truy cập, file ảnh hoặc signed URL.

Tab theo mẫu cũ 21 cột A–U được nâng cấp bằng cách thêm hai cột V–W, giữ nguyên vị trí các cột cũ. Nhấn **Đồng bộ tất cả** để cập nhật hai trường mới cho cả các đơn đã đồng bộ trước đây. Không cần migration DB mới vì các trường nằm trong `order_data` hiện tại.

- Không đổi tiêu đề, xóa/chèn cột hoặc sửa cột A. Thông tin A–W sẽ được cập nhật lại từ DB. Dùng tab khác để ghi chú/đối soát thủ công và ưu tiên filter view.
- Không sắp xếp, chèn/xóa/di chuyển dòng trong lúc đồng bộ đang chạy. Lease chỉ điều phối ứng dụng, không khóa thao tác của người dùng Google Sheets. Khi ứng dụng không chạy đồng bộ, thứ tự dòng có thể thay đổi; lần sau hệ thống tìm lại theo mã.
- Đổi `GOOGLE_SHEETS_ID` hoặc tab mới thì nhấn **Đồng bộ tất cả** để đưa cả các đơn từng đồng bộ sang đích mới. Hệ thống không tự xóa dữ liệu trên đích cũ.
- Khi 403: kiểm tra Sheets API và quyền Editor; 404: kiểm tra ID/quyền chia sẻ; 429: chờ rồi thử lại. Lỗi chỉ hiển thị thông báo đã lọc, không in khóa hoặc thông tin người đăng ký vào log.
- Các biến Google chỉ kết luận **đã điền cấu hình**, không có nghĩa đã xác thực kết nối. Lần đồng bộ đầu tiên sẽ kiểm tra quyền thực tế.

## Kiểm thử

`pnpm test`, `pnpm typecheck`, `pnpm build`. SQL riêng `tests/sheets-database.sql` chạy trên PostgreSQL kiểm thử sau V1, V3, V8 để kiểm tra backfill/trigger, lease chống chạy đồng thời, retry và thay đổi phiên bản trong khi đang ghi. Không tự chạy migration vào Supabase thật hoặc gửi dữ liệu thật khi chưa cấu hình Google.
