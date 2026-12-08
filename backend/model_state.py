"""Holds the single model instance loaded at startup, shared by app.py and the route blueprints.

Importing `app` from a blueprint would re-execute app.py when the server is started with
`python app.py` (it runs as __main__), so the shared state lives here instead.
"""
from model_loader import load_model

model = None
device = "cpu"
loaded = False
untrained = False
error = None

UNTRAINED_WARNING = "UNTRAINED MODEL: random weights, predictions are not meaningful."


def initialise():
    """Load the model once. Never raises: failures are recorded in `error`."""
    global model, device, loaded, untrained, error
    try:
        model, device = load_model()
        loaded = True
        untrained = bool(getattr(model, "is_untrained", False))
    except Exception as exc:  # noqa: BLE001 - reported through /api/health and 503 responses
        model, device, loaded, untrained, error = None, "cpu", False, False, str(exc)
    return loaded


def unavailable_payload():
    return {
        "error": "Prediction is unavailable because the trained model weights are not loaded.",
        "details": "The server administrator needs to install the model weights file; see the server log.",
    }
