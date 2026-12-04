import configparser
import shutil
import sys
from pathlib import Path
from typing import Any, Dict, Optional

IS_FROZEN = getattr(sys, "frozen", False)
BUNDLE_DIR = Path(sys._MEIPASS) if IS_FROZEN else Path(__file__).resolve().parent
APP_DIR = Path(sys.executable).resolve().parent if IS_FROZEN else Path(__file__).resolve().parent

CONFIG_FILE = APP_DIR / "config.ini"
DATA_DIR = APP_DIR / "data"

VALID_STRATEGIES = {"optimized", "grid", "pinwheel-center", "brick", "cross"}

DEFAULT_CONFIG_INI = """[server]
# Dia chi lang nghe (0.0.0.0 cho phep truy cap LAN, 127.0.0.1 chi may local)
host = 0.0.0.0
# Cong chay web server
port = 8000
# Tu dong mo trinh duyet khi chay ung dung (true / false)
auto_open_browser = true

[defaults]
# Kich thuoc thung mac dinh (mm) va trong luong (kg)
box_length = 300
box_width = 200
box_height = 150
box_weight = 2
# Tong so thung don hang mac dinh
total_boxes = 100
# Chieu cao toi da cho phep (mm)
max_height = 1800
# Gioi han tai trong don hang (kg)
max_weight = 1500
# Tinh ca chieu cao de pallet (144mm) vao gioi han chieu cao (true / false)
include_pallet_height = true
# Chien luoc mac dinh: optimized | grid | pinwheel-center | brick | cross
strategy = optimized
# Ten pallet mac dinh (de trong = chon pallet dau tien trong data/pallet.json)
default_pallet =
# Hien thi khung gioi han chieu cao trong 3D (true / false)
show_height_cage = true
"""


def ensure_runtime_files() -> None:
    """Ensure writable data directory, data JSON files, and config.ini exist beside APP_DIR."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    if not CONFIG_FILE.exists():
        bundled_ini = BUNDLE_DIR / "config.ini"
        if bundled_ini.exists():
            shutil.copy2(bundled_ini, CONFIG_FILE)
        else:
            CONFIG_FILE.write_text(DEFAULT_CONFIG_INI, encoding="utf-8")

    for filename in ("pallet.json", "simulations.json"):
        target = DATA_DIR / filename
        if not target.exists():
            bundled_data = BUNDLE_DIR / "data" / filename
            if bundled_data.exists():
                shutil.copy2(bundled_data, target)


def _get_str(parser: configparser.ConfigParser, section: str, option: str, fallback: str) -> str:
    try:
        if not parser.has_option(section, option):
            return fallback
        val = parser.get(section, option).strip()
        return val
    except Exception:
        return fallback


def _get_int(
    parser: configparser.ConfigParser,
    section: str,
    option: str,
    fallback: int,
    min_value: Optional[int] = None,
    max_value: Optional[int] = None,
) -> int:
    try:
        if not parser.has_option(section, option):
            return fallback
        raw = parser.get(section, option).strip()
        if not raw:
            return fallback
        val = int(float(raw))
        if min_value is not None and val < min_value:
            return fallback
        if max_value is not None and val > max_value:
            return fallback
        return val
    except Exception:
        return fallback


def _get_float(
    parser: configparser.ConfigParser,
    section: str,
    option: str,
    fallback: float,
    min_value: Optional[float] = None,
    strictly_positive: bool = False,
) -> float:
    try:
        if not parser.has_option(section, option):
            return fallback
        raw = parser.get(section, option).strip()
        if not raw:
            return fallback
        val = float(raw)
        if strictly_positive and val <= 0:
            return fallback
        if min_value is not None and val < min_value:
            return fallback
        return int(val) if val.is_integer() else val
    except Exception:
        return fallback


def _get_bool(parser: configparser.ConfigParser, section: str, option: str, fallback: bool) -> bool:
    try:
        if not parser.has_option(section, option):
            return fallback
        return parser.getboolean(section, option)
    except Exception:
        return fallback


def load_app_config(config_path: Optional[Path] = None) -> Dict[str, Any]:
    """Load and validate configuration from config.ini with safe fallbacks."""
    target = Path(config_path) if config_path is not None else CONFIG_FILE
    parser = configparser.ConfigParser()
    if target.exists():
        try:
            parser.read(target, encoding="utf-8")
        except Exception:
            parser = configparser.ConfigParser()

    host = _get_str(parser, "server", "host", "0.0.0.0") or "0.0.0.0"
    port = _get_int(parser, "server", "port", 8000, min_value=1, max_value=65535)
    auto_open_browser = _get_bool(parser, "server", "auto_open_browser", True)

    box_length = _get_float(parser, "defaults", "box_length", 300, strictly_positive=True)
    box_width = _get_float(parser, "defaults", "box_width", 200, strictly_positive=True)
    box_height = _get_float(parser, "defaults", "box_height", 150, strictly_positive=True)
    box_weight = _get_float(parser, "defaults", "box_weight", 2, min_value=0)
    total_boxes = _get_int(parser, "defaults", "total_boxes", 100, min_value=1)
    max_height = _get_float(parser, "defaults", "max_height", 1800, strictly_positive=True)
    max_weight = _get_float(parser, "defaults", "max_weight", 1500, min_value=0)
    include_pallet_height = _get_bool(parser, "defaults", "include_pallet_height", True)

    raw_strategy = _get_str(parser, "defaults", "strategy", "optimized").lower()
    strategy = raw_strategy if raw_strategy in VALID_STRATEGIES else "optimized"

    default_pallet = _get_str(parser, "defaults", "default_pallet", "")
    show_height_cage = _get_bool(parser, "defaults", "show_height_cage", True)

    return {
        "server": {
            "host": host,
            "port": port,
            "auto_open_browser": auto_open_browser,
        },
        "defaults": {
            "boxLength": box_length,
            "boxWidth": box_width,
            "boxHeight": box_height,
            "boxWeight": box_weight,
            "totalBoxes": total_boxes,
            "maxHeight": max_height,
            "maxWeight": max_weight,
            "includePalletHeight": include_pallet_height,
            "strategy": strategy,
            "defaultPallet": default_pallet,
            "showHeightCage": show_height_cage,
        },
    }
