#!/usr/bin/env python3
"""
Simple HTTP server to test the refactored pallet simulation application.
Run this script and open http://localhost:8080 in your browser.
"""

import http.server
import socketserver
import webbrowser
import os
import threading
import time

PORT = 8080

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.dirname(__file__), **kwargs)
    
    def end_headers(self):
        # Add CORS headers to allow module loading
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        super().end_headers()

def open_browser():
    """Open browser after a short delay"""
    time.sleep(1.5)
    webbrowser.open(f'http://localhost:{PORT}')
    webbrowser.open(f'http://localhost:{PORT}/test.html')

if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Starting server at http://localhost:{PORT}")
        print(f"Test page: http://localhost:{PORT}/test.html")
        print(f"Main app: http://localhost:{PORT}/index.html")
        print("Press Ctrl+C to stop the server")
        
        # Open browser in a separate thread
        browser_thread = threading.Thread(target=open_browser)
        browser_thread.daemon = True
        browser_thread.start()
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped")
