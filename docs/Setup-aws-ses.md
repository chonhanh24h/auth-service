
## Bước 1: Tạo IAM Policy cho SES
Đầu tiên, chúng ta sẽ tạo một chính sách (policy) chỉ cho phép gửi email.

Đăng nhập vào AWS Console.

Tìm và truy cập dịch vụ IAM.

Chọn Policies từ menu bên trái, sau đó nhấn Create policy.

Chọn tab JSON và dán đoạn mã sau vào:
```json
JSON
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "ses:SendEmail",
                "ses:SendRawEmail"
            ],
            "Resource": "*"
        }
    ]
}
```

Nhấn Next, đặt tên cho Policy (ví dụ: SESLocalSendPolicy), sau đó nhấn Create policy.

## Bước 2: Tạo IAM User và gán quyền
Trong menu IAM, chọn Users -> Create user.

Đặt tên cho User (ví dụ: dev-local-user). Nhấn Next.

Trong phần Permissions options, chọn Attach policies directly.

Tìm kiếm policy SESLocalSendPolicy mà bạn vừa tạo ở Bước 1 và tích chọn nó.

Nhấn Next -> Create user.

## Bước 3: Lấy Access Key và Secret Key
Sau khi tạo User thành công, nhấn vào tên User đó trong danh sách.

Chọn tab Security credentials.

Cuộn xuống phần Access keys và nhấn Create access key.

Chọn Local code (để thực hành gửi email từ code local).

Nhấn Next -> Create access key.

Quan trọng: Hãy tải file .csv hoặc copy Access Key ID và Secret Access Key ngay lúc này. Đây là lần duy nhất bạn thấy Secret Key.

## Bước 4: Cấu hình trên máy Local
Bạn có thể sử dụng AWS CLI để cấu hình nhanh gọn và an toàn.

Cài đặt AWS CLI nếu máy bạn chưa có.

Mở Terminal/Command Prompt và chạy lệnh:

```Bash
aws configure
```

Nhập thông tin theo yêu cầu:

AWS Access Key ID: Dán Access Key đã tạo ở Bước 3.

AWS Secret Access Key: Dán Secret Key đã tạo ở Bước 3.

Default region name: Nhập vùng bạn đang dùng (ví dụ: ap-southeast-1).

Default output format: Nhập json.

## Bước 5: Xác thực Email (Sandbox Mode)
Vì tài khoản mới thường nằm trong Sandbox Mode, bạn phải xác thực email người nhận trước khi gửi:

Vào dịch vụ Amazon SES trong AWS Console.

Chọn Verified identities -> Create identity.

Chọn Email address, nhập email của bạn và nhấn Create identity.

Mở hộp thư email đó và nhấn vào đường link xác thực mà AWS gửi tới.

***Lưu ý bảo mật từ Senior DevOps***

Không bao giờ commit file .csv chứa key hoặc để lộ các cặp Key này trên Git.

Nếu bạn sử dụng LocalStack trong tương lai, bạn có thể mô phỏng các quyền này mà không cần dùng tài khoản thực, giúp tiết kiệm và an toàn hơn.