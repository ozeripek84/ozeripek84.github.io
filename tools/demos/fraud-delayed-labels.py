"""The model of Fraud-Delayed-Labels-ML for the browser, copied unchanged, and the few measured numbers its page tells.

    python tools/demos/fraud-delayed-labels.py <clone>
"""
import json
import shutil
import sys
from pathlib import Path

clone, out = Path(sys.argv[1]), Path(__file__).parents[2] / "live/fraud-delayed-labels"
out.mkdir(parents=True, exist_ok=True)
for name in ("model.js", "model.json"):
    shutil.copyfile(clone / "web" / name, out / name)
found = json.loads((clone / "evals/results/measured.json").read_text())
alarms = found["fairness"]["one cut"]["false alarms"]
(out / "data.json").write_text(json.dumps({"stopped": {"older": alarms["50 and older"]["mean"], "younger": alarms["younger"]["mean"]}}))
