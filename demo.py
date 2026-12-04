#!/usr/bin/env python3
"""
Demo script for Pallet Stacking Simulator
Shows different packing scenarios and their results
"""

import requests
import json
import time

BASE_URL = "http://localhost:8000"

def test_packing_scenario(pallet_name, box_dims, strategy, target_quantity):
    """Test a single packing scenario"""
    # Get pallet data
    pallets_response = requests.get(f"{BASE_URL}/api/pallets")
    pallets = pallets_response.json()
    
    # Find the selected pallet
    selected_pallet = None
    for pallet in pallets['standard']:
        if pallet['name'] == pallet_name:
            selected_pallet = pallet
            break
    
    if not selected_pallet:
        print(f"Pallet {pallet_name} not found!")
        return None
    
    # Prepare simulation request
    simulation_data = {
        "pallet": selected_pallet,
        "box": {
            "length": box_dims[0],
            "width": box_dims[1], 
            "height": box_dims[2],
            "weight": box_dims[3]
        },
        "strategy": strategy,
        "target_quantity": target_quantity
    }
    
    # Run simulation
    try:
        response = requests.post(f"{BASE_URL}/api/simulate", json=simulation_data)
        if response.status_code == 200:
            return response.json()
        else:
            print(f"Error: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"Request failed: {e}")
        return None

def run_demo_scenarios():
    """Run multiple demo scenarios"""
    print("🎯 Pallet Stacking Simulator - Demo Scenarios")
    print("=" * 50)
    
    scenarios = [
        {
            "name": "Thùng điện tử nhỏ",
            "pallet": "EUR Pallet (EPAL 1)",
            "box": [350, 250, 180, 3],
            "strategy": "grid",
            "quantity": 16
        },
        {
            "name": "Hàng thực phẩm",
            "pallet": "US Pallet 48x40", 
            "box": [450, 350, 250, 8],
            "strategy": "cross",
            "quantity": 18
        },
        {
            "name": "Hàng dệt may",
            "pallet": "Asian Pallet 1100x1100",
            "box": [400, 400, 300, 5],
            "strategy": "pinwheel-center",
            "quantity": 16
        },
        {
            "name": "Thùng carton lớn",
            "pallet": "EUR Pallet 2 (EPAL 2)",
            "box": [500, 400, 300, 10],
            "strategy": "brick",
            "quantity": 12
        },
        {
            "name": "Hàng gia dụng",
            "pallet": "EUR Pallet 3 (EPAL 3)",
            "box": [300, 300, 200, 4],
            "strategy": "pinwheel-edge",
            "quantity": 20
        }
    ]
    
    results = []
    
    for i, scenario in enumerate(scenarios, 1):
        print(f"\n📦 Kịch bản {i}: {scenario['name']}")
        print(f"   Pallet: {scenario['pallet']}")
        print(f"   Thùng: {scenario['box'][0]}x{scenario['box'][1]}x{scenario['box'][2]}mm")
        print(f"   Chiến lược: {scenario['strategy']}")
        print(f"   Số lượng: {scenario['quantity']}")
        
        result = test_packing_scenario(
            scenario['pallet'],
            scenario['box'],
            scenario['strategy'],
            scenario['quantity']
        )
        
        if result:
            print(f"   ✅ Kết quả:")
            print(f"      - Tổng thùng: {result['total_boxes']}")
            print(f"      - Thùng/lớp: {result['boxes_per_layer']}")
            print(f"      - Số lớp: {result['layers']}")
            print(f"      - Hiệu suất: {result['utilization']:.1f}%")
            print(f"      - Chiều cao tổng: {result['total_height']}mm")
            
            results.append({
                'scenario': scenario['name'],
                'result': result
            })
        else:
            print(f"   ❌ Thất bại!")
    
    # Summary
    print("\n" + "=" * 50)
    print("📊 TÓM TẮT KẾT QUẢ")
    print("=" * 50)
    
    for result in results:
        r = result['result']
        print(f"{result['scenario']:<20}: {r['total_boxes']:>3} thùng, {r['utilization']:>5.1f}% hiệu suất")
    
    # Find best efficiency
    if results:
        best = max(results, key=lambda x: x['result']['utilization'])
        print(f"\n🏆 Hiệu suất cao nhất: {best['scenario']} ({best['result']['utilization']:.1f}%)")

def test_strategies_comparison():
    """Compare all strategies for the same box/pallet combination"""
    print("\n\n🔄 SO SÁNH CÁC CHIẾN LƯỢC")
    print("=" * 50)
    
    pallet_name = "EUR Pallet (EPAL 1)"
    box_dims = [300, 200, 150, 2]
    strategies = ["grid", "pinwheel-center", "pinwheel-edge", "brick", "cross"]
    
    print(f"Pallet: {pallet_name}")
    print(f"Thùng: {box_dims[0]}x{box_dims[1]}x{box_dims[2]}mm")
    print(f"Trọng lượng: {box_dims[3]}kg")
    print("\nChiến lược          | Thùng | Lớp | Hiệu suất")
    print("-" * 45)
    
    for strategy in strategies:
        result = test_packing_scenario(pallet_name, box_dims, strategy, 20)
        if result:
            print(f"{strategy:<18} | {result['total_boxes']:>5} | {result['layers']:>3} | {result['utilization']:>7.1f}%")

def main():
    """Main demo function"""
    print("🚀 Khởi động demo...")
    
    # Check if server is running
    try:
        response = requests.get(f"{BASE_URL}/", timeout=5)
        if response.status_code != 200:
            print("❌ Server không phản hồi đúng!")
            return
    except:
        print("❌ Không kết nối được đến server!")
        print("Vui lòng khởi động server: python main.py")
        return
    
    print("✅ Server đã sẵn sàng!")
    
    # Run demo scenarios
    run_demo_scenarios()
    
    # Compare strategies
    test_strategies_comparison()
    
    print("\n\n🎉 Demo hoàn tất!")
    print("Truy cập http://localhost:8000/static/index.html để xem giao diện 3D")

if __name__ == "__main__":
    main()
