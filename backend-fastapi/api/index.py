from pathlib import Path
import sys

SRC_DIR = str(Path(__file__).resolve().parents[1] / "src")
if SRC_DIR not in sys.path:
    sys.path.insert(0, SRC_DIR)

from drp.main import app  # noqa: E402

__all__ = ["app"]
