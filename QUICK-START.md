# 🚀 Hướng dẫn Nhanh

## Khởi động Server

### Cách đơn giản nhất:
```bash
start-main.bat
```

## Truy cập

1. **Trang chính**: http://localhost:8000/
2. **Quản lý Pallet**: http://localhost:8000/pallet-manager.html

## Sử dụng Quản lý Pallet

### Thêm Pallet mới
1. Điền thông tin vào form "➕ Thêm Pallet Mới"
2. Click "Thêm Pallet"
3. Pallet mới xuất hiện trong danh sách

### Chỉnh sửa Pallet
1. Click nút "✏️ Sửa" trên pallet muốn chỉnh sửa
2. Thay đổi thông tin
3. Click "💾 Lưu" để lưu thay đổi
4. Hoặc "❌ Hủy" để hủy bỏ

### Xóa Pallet
1. Click nút "🗑️ Xóa" (chỉ có trên pallet tùy chỉnh)
2. Xác nhận xóa

### Quay lại Trang chính
- Click "← Quay lại Mô phỏng"

## Lưu ý

- Pallet chuẩn (EUR, US, Asian) có thể sửa nhưng không thể xóa
- Pallet tùy chỉnh có thể sửa và xóa
- Dữ liệu lưu tự động vào `data/pallet.json`
- Nếu lưu thất bại, file sẽ tự động download

## Khắc phục lỗi

Nếu gặp lỗi "Not Found":
1. Đảm bảo đang chạy `start-main.bat`
2. Kiểm tra port 8000 chưa bị chiếm
3. Xem file TROUBLESHOOTING.md để biết thêm chi tiết
