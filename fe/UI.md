# Anh Thơ Beauty & Spa · Hướng dẫn frontend

Chạy lệnh trong thư mục chứa `package.json` của frontend. Dùng Node 22.24 hoặc phiên bản tương thích với Vite của dự án.

```sh
npm ci
npm run dev
npm run lint
npm run build
npm run preview
```

## Giao diện

- Tailwind CSS 4 được biên dịch bằng plugin Vite. Màu và phông chữ nằm ở `src/css/index.css`, `fonts.css` và `tailwind.css`. Nút, thẻ, ô nhập, thanh bước và hộp thoại dùng chung nằm ở `src/components/UI.tsx`. Các tệp CSS của từng trang dùng lớp components và @apply. Phần CSS viết tay xử lý các hiệu ứng, hình dạng, bảng và chế độ tương phản.
- Âm thanh nằm ở `src/components/useSpaAudio.ts`. Trình duyệt có thể yêu cầu một thao tác sau khi tải lại để tiếp tục phát. Chuyển động theo tùy chọn hệ điều hành.
- `src/App.tsx` tải trang theo đường dẫn, khai báo tiêu đề, mô tả, canonical, Open Graph và noindex. Khi triển khai, cấu hình máy chủ trả ứng dụng cho các URL hợp lệ kể cả khi tải lại. Với URL lạ, trả HTML của ứng dụng kèm mã HTTP 404 để cả người dùng và công cụ tìm kiếm nhận đúng kết quả. Metadata được đặt phía trình duyệt. Trình thu thập không chạy JavaScript có thể chỉ đọc được index.html.

## Cấu hình và dữ liệu

Sao chép những biến cần dùng từ `.env.example` sang `.env.local`. Khởi động lại Vite hoặc build lại sau khi thay đổi. Các biến VITE_ đều có thể đọc được từ trình duyệt. Chỉ đặt URL công khai ở đây, giữ khóa bí mật tại máy chủ.

| Biến | Cách dùng |
| --- | --- |
| VITE_API_URL | API hiện có cho đăng ký và đặt lịch. Mặc định là http://localhost:3000 |
| VITE_OPEN_TIME, VITE_CLOSE_TIME | Giờ hiển thị tại footer, định dạng HH:mm theo giờ Việt Nam, tạm đặt 08:00–18:00 hằng ngày |
| VITE_ZALO_URL | Cần xác minh tài khoản chính thức. Giá trị ban đầu dùng số trên đường dẫn WhatsApp cũ |
| VITE_OTP_URL | Địa chỉ gốc API xác thực SMS. Để trống sẽ vô hiệu hóa gửi mã |
| VITE_CHECKOUT_URL | URL đầy đủ của API tạo đơn cho danh mục frontend. Để trống sẽ dùng quy trình WhatsApp |

### Đăng nhập và đặt lịch

- Đăng ký giữ POST /auth/register. Đăng nhập bằng mật khẩu và quên mật khẩu vẫn là giao diện cũ chưa có phiên đăng nhập. Luồng OTP cần máy chủ hỗ trợ hai yêu cầu POST JSON dưới VITE_OTP_URL.
- /request nhận `{phone}`, trả `{challenge: string}`. /verify nhận `{phone, challenge, otp}`, trả `{authenticated: true}` và tạo phiên qua cookie. Frontend dùng credentials include. Máy chủ quản lý TTL, giới hạn số lần thử, gửi SMS, CORS và phiên đăng nhập.
- /booking gửi POST /bookings với `{name, phone, service, appointmentAt}`. Kỹ thuật viên được ghi kèm trong nội dung service nếu khách chọn. Phiếu hẹn hiển thị sau phản hồi thành công. Giờ trống và phân công nhân viên cần spa xác nhận. Lịch quản trị hiện dùng bộ dữ liệu mẫu riêng.

### Sản phẩm và thanh toán

- Hai giỏ giữ khóa `anhtho-products-cart` và `anhtho-spa-cart`. Món chọn thanh toán, gói quà và mã giảm lưu trong phiên tab. Gói quà là yêu cầu gửi kèm đơn. Phí giao hàng tạm tính 30.000đ dưới 500.000đ, miễn phí từ 500.000đ trước giảm giá.
- Voucher tạo tại /admin/promotions lưu trong localStorage của cùng trình duyệt. Chọn mã đang bật, còn hạn và đúng đối tượng. Giỏ sản phẩm hỗ trợ mã toàn đơn hoặc sản phẩm khớp tên. Các bảng admin dùng dữ liệu mẫu sẵn có. Một số thay đổi mất khi tải lại. Không dùng giá hay quyền hạn do trình duyệt cung cấp làm căn cứ thực hiện giao dịch.
- Khi chưa có API tạo đơn, khách chọn phương thức mong muốn và tự gửi nội dung đã soạn qua WhatsApp. Không có xác nhận đã nhận tiền. Khi kết nối, frontend gửi POST JSON đến VITE_CHECKOUT_URL theo cấu trúc sau.

```json
{
  "contact": {"name":"Tên khách","phone":"0900000000","address":"Địa chỉ","note":""},
  "payment":"VietQR",
  "gift":true,
  "coupon":"",
  "items":[{"id":"serum","quantity":1}]
}
```

Phương thức chấp nhận gồm cod, bank, VietQR, MoMo, ZaloPay và VNPay. Máy chủ cần ánh xạ ID chuỗi, kiểm tra hàng, tính lại giá, phí và ưu đãi, tạo đơn và trả JSON như dưới đây. Trường paymentUrl là tùy chọn, chỉ nhận HTTPS. Máy chủ kết nối cổng thanh toán và xác thực kết quả qua webhook.

```json
{"orderCode":"AT-001","total":500000,"paymentUrl":"https://example.com/pay/AT-001"}
```

### Nội dung cần xác nhận trước khi công khai

Kiểm tra tên, chuyên môn trong `src/team.ts`, mốc thương hiệu trong Story, nội dung blog, quyền lợi thành viên, thẻ quà tặng, số liên hệ và giá theo từng trang. Gói 3 buổi bằng 3 lần đơn giá hiển thị ở trang dịch vụ. Giá trong biểu mẫu đặt lịch có nguồn riêng như dự án gốc. Thanh đánh giá dùng điểm tổng hợp và số lượt có sẵn. Gợi ý mua cùng dựa trên nhóm sản phẩm. Thẻ quà tặng mở cuộc trò chuyện hỏi mua, thành viên dẫn đến đăng ký.

## Thay ảnh sau

- Thay đường dẫn ở `src/spaImages.ts` hoặc thay trực tiếp tệp cùng tên trong `public/home`. Ảnh chính nên có hai kích thước WebP, chủ thể nằm phía phải để chừa chỗ tiêu đề.
- Dùng ảnh riêng cho before và after, cùng góc chụp, kích thước và ánh sáng, có sự đồng ý của người trong ảnh. Hiện hai ảnh chỉ minh họa thanh kéo.
- Ảnh sản phẩm thay ở `src/catalog.ts`. Dùng nền đồng nhất và kiểm tra lại khi phóng to.

## Danh sách tự kiểm tra

- [ ] Chạy lint và build. Mở trực tiếp từng URL, tải lại trang chi tiết và thử URL sai.
- [ ] Thử menu, tìm không dấu, giỏ trượt, chuyển vi/en, chế độ tối, tương phản cao, âm thanh sau tải lại và giảm chuyển động.
- [ ] Kiểm tra ở 320, 390, 768, 900, 1024 và 1280 px. Bảng rộng chỉ được cuộn bên trong khung.
- [ ] Thử lọc dịch vụ, thanh trước/sau, câu hỏi loại da, yêu thích, xem nhanh, phóng to và thêm cả bộ.
- [ ] Chọn một phần giỏ, tăng giảm, xóa, thử hai phía mốc miễn phí giao hàng, mã đúng, sai, hết hạn và gói quà.
- [ ] Thử đủ 5 bước đặt lịch, quay lại sửa, kiểm tra giờ đã qua, lỗi API và phiếu hẹn sau khi máy chủ nhận yêu cầu.
- [ ] Trên môi trường thử của nhà cung cấp, kiểm tra OTP sai, hết hạn, gửi lại và tạo phiên. Kiểm tra từng cổng thanh toán, hủy, lỗi và đối soát trước khi mở cho khách.
- [ ] Thử admin thu gọn, chuyển tháng, chọn nhiều dòng, kéo bảng, thêm và sửa trong ngăn bên phải, đóng bằng Escape.
