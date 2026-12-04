# 🚀 CHỌN SERVER ĐỂ CHẠY

Bạn có 2 lựa chọn để chạy ứng dụng:

## ✅ Cách 1: Server đơn giản (Khuyến nghị)

**File:** `server.py`

**Ưu điểm:**
- Đơn giản, nhẹ
- Không cần cài đặt thêm package
- Chỉ serve static files

**Chạy:**
```bash
python server.py
```
hoặc
```bash
start.bat
```

---

## 🔧 Cách 2: FastAPI Server (Có sẵn API endpoints)

**File:** `main.py`

**Ưu điểm:**
- Có sẵn API endpoints (tuy không còn dùng cho tính toán)
- Có API docs tại /docs
- Auto-reload khi code thay đổi

**Yêu cầu:**
```bash
pip install fastapi uvicorn
```

**Chạy:**
```bash
python main.py
```
hoặc
```bash
start-main.bat
```

---

## 📊 So sánh

| Tính năng | server.py | main.py |
|-----------|-----------|---------|
| Serve static files | ✅ | ✅ |
| Không cần cài đặt | ✅ | ❌ (cần fastapi) |
| Nhẹ, nhanh | ✅ | ⚠️ |
| API endpoints | ❌ | ✅ (không dùng) |
| Auto-reload | ❌ | ✅ |

---

## 💡 Khuyến nghị

**Dùng `server.py`** nếu bạn chỉ cần chạy ứng dụng đơn giản.

**Dùng `main.py`** nếu bạn muốn có API endpoints hoặc đang phát triển thêm tính năng backend.

---

## ⚠️ Lưu ý quan trọng

Dù chạy server nào, ứng dụng đều hoạt động giống nhau vì:
- Tất cả tính toán đã chuyển sang JavaScript
- Backend chỉ serve static files
- Dữ liệu lưu trong LocalStorage (trình duyệt)

Sau khi chạy server, truy cập: **http://localhost:8000/**
