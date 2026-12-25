# Mochy — Download hub

Mochy là website Node.js có trang Public và khu vực Internal dành riêng cho chủ web.

## Tính năng
- Trang Public có tìm kiếm, lọc danh mục và tải file.
- Nút Internal ở góc phải dẫn đến trang đăng nhập bằng một token.
- Chủ web có thể tải file lên, chọn Public hoặc Internal, thêm link ngoài và xóa file.
- File Internal không xuất hiện trên Public API và chỉ tải được khi đã đăng nhập.
- Link ngoài dùng `/go/:id` để chuyển tiếp tới URL do chủ web nhập.

## Chạy trên máy tính
Cần Node.js 20 trở lên.

```bash
npm install
```

Sao chép `.env.example` thành `.env`, sau đó thay các giá trị bí mật bằng chuỗi ngẫu nhiên mới:
- `MOCHY_ADMIN_TOKEN`: token đăng nhập Internal (ít nhất 24 ký tự).
- `SESSION_SECRET`: khóa ký session, cũng nên là chuỗi ngẫu nhiên dài.

Chạy:

```bash
npm start
```

Mở `http://localhost:3000`.

## Đưa lên Internet
Đưa toàn bộ thư mục dự án lên một máy chủ Node.js có ổ đĩa lưu trữ bền vững. Cấu hình biến môi trường trong trang quản lý hosting, bật HTTPS, đặt `NODE_ENV=production`, và dùng ổ đĩa persistent cho `data/`. Không tải `.env` lên Git hoặc gửi cho người khác.

## Lưu ý bảo mật và vận hành
- Token đã từng được gửi trong cuộc trò chuyện; hãy tạo token mới, không tái sử dụng token đó.
- Ví dụ này lưu dữ liệu trong `data/files.json` và file trong `data/uploads/`; cần backup thư mục `data/`.
- Giới hạn upload mặc định là 250 MB.
- Trước khi mở công khai, nên thay session MemoryStore mặc định bằng Redis hoặc session store bền vững, thêm giới hạn số lần đăng nhập và kiểm tra/quét file tải lên.
- Mochy chỉ chuyển hướng tới link ngoài mà bạn cung cấp. Muốn kiếm tiền qua quảng cáo/link rút gọn, cần đăng ký và tuân thủ điều khoản của một nhà cung cấp bên ngoài; không có khoản thu nhập tự động được bảo đảm.
