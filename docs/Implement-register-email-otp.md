## Luồng xử lý đề xuất
Để hệ thống hoạt động chuyên nghiệp, bạn hãy triển khai theo luồng này:

Bước 1 (Auth-service): User gửi request lấy mã OTP qua email. Service validate email, tạo mã OTP và lưu vào Redis (với TTL 5-10 phút).

Bước 2 (Auth-service): Thay vì gửi email trực tiếp, bạn bắn một sự kiện REGISTER_OTP_REQUESTED vào Message Queue (RabbitMQ).

Bước 3 (Notification-service): Consumer lắng nghe sự kiện này và thực hiện lệnh gửi email thực tế.

Bước 4 (Auth-service): Trả về phản hồi 200 OK cho Frontend: "Đăng ký thành công, vui lòng kiểm tra email để lấy mã OTP".

Bước 5 (Frontend): Người dùng nhập mã OTP và Frontend gửi request đăng ký tài khoản với OTP.

Bước 6 (Auth-service): Service validate email, mã OTP và tạo tài khoản. Trả về phản hồi 200 OK cho Frontend: "Đăng ký thành công, vui lòng đăng nhập".

## Lưu ý kỹ thuật cho dự án
Redis là "chìa khóa": Với OTP, đừng lưu vào MongoDB. Hãy lưu vào Redis với SETEX (Set with Expiration). Điều này giúp tự động xóa mã sau khi hết hạn, không làm rác database chính.

Retry Policy: Hãy cấu hình retry trong notification-service. Nếu lỗi kết nối mạng, hãy thử lại 3 lần trước khi log lỗi vào hệ thống giám sát.

Lưu ý bảo mật: Hãy cấu hình rate limiting trong auth-service. Nếu user gửi quá nhiều request lấy mã OTP, hãy trả về lỗi 429 Too Many Requests. (cần suy nghĩ thêm, vì có thể sẽ triển khai rate limiting chung cho cả dự án).

Với hệ thống NestJS thực tế, đây là phương án cân bằng giữa bảo mật, hiệu năng và độ đơn giản:

    ✅ Sinh OTP bằng crypto.randomInt().
    ✅ Lưu SHA-256(OTP + OTP_SECRET) trong Redis thay vì OTP thuần.
    ✅ TTL 3–5 phút.
    ✅ Giới hạn số lần nhập sai (ví dụ 5 lần).
    ✅ Rate limit việc gửi OTP (ví dụ 1 lần/phút, tối đa 5 lần/giờ).
    ✅ Xóa OTP ngay sau khi xác thực thành công để tránh tái sử dụng.