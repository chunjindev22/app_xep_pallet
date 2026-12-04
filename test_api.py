import requests
import json

BASE_URL = 'http://localhost:8000'

# Test simulation
print('Testing simulation API...')

simulation_data = {
    'pallet': {
        'name': 'EUR Pallet (EPAL 1)', 
        'length': 1200, 
        'width': 800, 
        'height': 144, 
        'max_weight': 1000
    },
    'box': {
        'length': 300, 
        'width': 200, 
        'height': 150, 
        'weight': 2
    },
    'strategy': 'grid',
    'target_quantity': 8
}

try:
    response = requests.post(f'{BASE_URL}/api/simulate', json=simulation_data)
    if response.status_code == 200:
        result = response.json()
        print('Simulation successful!')
        print(f'Boxes per layer: {result["boxes_per_layer"]}')
        print(f'Total boxes: {result["total_boxes"]}')
        print(f'Layers: {result["layers"]}')
        print(f'Utilization: {result["utilization"]:.1f}%')
        print(f'Strategy: {result["strategy"]}')
    else:
        print(f'Error: {response.status_code}')
        print(response.text)
except Exception as e:
    print(f'Request failed: {e}')
