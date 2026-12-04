import sys
import tempfile
from pathlib import Path
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app_config import load_app_config  # noqa: E402
from main import app, PALLET_DATA_FILE  # noqa: E402


def test_config_loader():
    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_path = Path(tmp_dir)

        custom_ini = tmp_path / "custom.ini"
        custom_ini.write_text(
            """[server]
host = 127.0.0.1
port = 9090
auto_open_browser = false

[defaults]
box_length = 450
box_width = 320
box_height = 210
box_weight = 4.5
total_boxes = 250
max_height = 2100
max_weight = 1200
include_pallet_height = false
strategy = grid
default_pallet = Pallet Gỗ
show_height_cage = false
""",
            encoding="utf-8",
        )
        cfg = load_app_config(custom_ini)
        assert cfg["server"] == {"host": "127.0.0.1", "port": 9090, "auto_open_browser": False}
        assert cfg["defaults"]["boxLength"] == 450
        assert cfg["defaults"]["boxWidth"] == 320
        assert cfg["defaults"]["boxHeight"] == 210
        assert cfg["defaults"]["boxWeight"] == 4.5
        assert cfg["defaults"]["totalBoxes"] == 250
        assert cfg["defaults"]["maxHeight"] == 2100
        assert cfg["defaults"]["maxWeight"] == 1200
        assert cfg["defaults"]["includePalletHeight"] is False
        assert cfg["defaults"]["strategy"] == "grid"
        assert cfg["defaults"]["defaultPallet"] == "Pallet Gỗ"
        assert cfg["defaults"]["showHeightCage"] is False

        bad_ini = tmp_path / "bad.ini"
        bad_ini.write_text(
            """[server]
port = abc
auto_open_browser = maybe

[defaults]
box_length = -5
box_weight = -1
total_boxes = 0
strategy = unknown_mode
""",
            encoding="utf-8",
        )
        fallback_cfg = load_app_config(bad_ini)
        assert fallback_cfg["server"]["port"] == 8000
        assert fallback_cfg["server"]["auto_open_browser"] is True
        assert fallback_cfg["defaults"]["boxLength"] == 300
        assert fallback_cfg["defaults"]["boxWeight"] == 2
        assert fallback_cfg["defaults"]["totalBoxes"] == 100
        assert fallback_cfg["defaults"]["strategy"] == "optimized"


def run_tests():
    test_config_loader()

    pallet_file = Path(PALLET_DATA_FILE)
    original_content = pallet_file.read_text(encoding="utf-8")

    client = TestClient(app)

    # 1. Static pages & JS modules
    r_index = client.get("/")
    assert r_index.status_code == 200
    assert "app-new.js" in r_index.text

    r_pm = client.get("/pallet-manager.html")
    assert r_pm.status_code == 200
    assert "Quản lý" in r_pm.text

    r_css = client.get("/styles.css")
    assert r_css.status_code == 200

    for js_file in [
        "/js/constants.js",
        "/js/packing-algorithms.js",
        "/js/pallet-calculator.js",
        "/js/scene-manager.js",
        "/js/app-new.js",
    ]:
        r_js = client.get(js_file)
        assert r_js.status_code == 200, f"Failed to serve {js_file}"

    # 2. Health check
    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "healthy"

    # 3. Config endpoint
    r_config = client.get("/api/config")
    assert r_config.status_code == 200
    assert r_config.headers.get("cache-control") == "no-cache"
    cfg = r_config.json()
    assert cfg["server"]["port"] == 8000
    assert cfg["defaults"]["boxLength"] == 300
    assert cfg["defaults"]["strategy"] == "optimized"

    # 4. Pallets UTF-8 response
    r_pallets = client.get("/api/pallets")
    assert r_pallets.status_code == 200
    payload = r_pallets.json()
    assert len(payload["standard"]) == 10
    assert any("Pallet Gỗ" in p["name"] for p in payload["standard"])

    # 5. Validation check on /api/save-pallets
    r_bad = client.post(
        "/api/save-pallets",
        json={
            "standard_pallets": [
                {"name": "Bad", "length": -10, "width": 100, "height": 144, "max_weight": 500}
            ],
            "custom_pallets": [],
        },
    )
    assert r_bad.status_code == 400

    # Ensure data/pallet.json was not modified
    assert pallet_file.read_text(encoding="utf-8") == original_content
    print("All backend & config tests passed!")


if __name__ == "__main__":
    run_tests()
