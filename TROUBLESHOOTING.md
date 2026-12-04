# 🔧 Khắc phục lỗi

## Lỗi "Not Found" hoặc không lưu được

### Giải pháp 1: Khởi động lại server
```bash
# Dừng server hiện tại (Ctrl+C)
# Chạy lại
start-api-server.bat
```

### Giải pháp 2: Kiểm tra dependencies
```bash
# Cài đặt lại
pip install fastapi uvicorn python-multipart

# Chạy server
python server-api.py
```

### Giải pháp 3: Sử dụng chế độ fallback
Nếu server không hoạt động:
1. Mở http://localhost:8000/pallet-manager.html
2. Thêm/sửa pallet như bình thường
3. Click "Lưu" - file sẽ tự động download
4. Copy file `pallet.json` vào thư mục `data/`
5. Refresh trang để thấy thay đổi

### Giải pháp 4: Chạy server đơn giản
Nếu không cần lưu tự động, dùng server cũ:
```bash
start-server.bat
```

Sau đó chỉnh sửa file `data/pallet.json` bằng text editor.

## Kiểm tra server đang chạy

Mở browser và truy cập:
- http://localhost:8000/ - Trang chính
- http://localhost:8000/api/pallets - API endpoint (nên thấy JSON)
- http://localhost:8000/pallet-manager.html - Trang quản lý

## Lỗi CORS

Nếu thấy lỗi CORS trong console:
1. Đảm bảo đang dùng `server-api.py` (có CORS middleware)
2. Truy cập qua `http://localhost:8000` (không phải `file://`)

## Lỗi Port đã được sử dụng

```bash
# Windows: Tìm và kill process
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Hoặc đổi port trong server-api.py
uvicorn.run(app, host="0.0.0.0", port=8001)
```

## Liên hệ

Nếu vẫn gặp lỗi, kiểm tra:
1. Python version >= 3.7
2. Tất cả dependencies đã cài
3. Đang ở đúng thư mục project
4. File `data/pallet.json` tồn tại và có quyền ghi
