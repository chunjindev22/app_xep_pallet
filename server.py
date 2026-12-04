#!/usr/bin/env python3
"""Simple HTTP server for static files"""
import http.server
import socketserver
import os

PORT = 8000

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Add CORS headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_GET(self):
        # Block access to public directory - redirect to root
        if self.path.startswith('/public'):
            self.send_response(301)
            self.send_header('Location', '/')
            self.end_headers()
            return
            
        # Serve index.html for root path
        if self.path == '/':
            self.path = '/index.html'
        return super().do_GET()

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    print("=" * 60)
    print("🚀 Pallet Simulation Server")
    print("=" * 60)
    print(f"✅ Server đang chạy tại: http://localhost:{PORT}")
    print(f"📁 Thư mục: {os.getcwd()}")
    print("=" * 60)
    print("\n⚠️  QUAN TRỌNG: Truy cập http://localhost:8000/")
    print("   (KHÔNG phải /public/index.html)\n")
    print("Nhấn Ctrl+C để dừng server\n")
    
    with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n\n👋 Server đã dừng")

