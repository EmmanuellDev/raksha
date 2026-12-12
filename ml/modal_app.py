"""Raksha risk model on Modal: the same FastAPI app as `python -m serve`, on one GPU, behind a fixed HTTPS URL.

Deploy (from ml/):  uv run --group deploy modal deploy modal_app.py
The base model is downloaded into the image at build time and the LoRA adapter is copied in, so a cold start only
loads weights. The container scales to zero when idle and wakes on the next request (about a minute).
The Modal secret named MODAL_SECRET_NAME must hold RISK_MODEL_TOKEN (the backend sends it as a Bearer token).
Deployment settings come from ml/.env on the machine that deploys (see .env.example); none has a default. Inside the
container they arrive as image environment variables.
"""
import os
from pathlib import Path

import modal

ML = Path(__file__).parent
ADAPTER_IN_IMAGE = "/root/adapter"
KEYS = ("RISK_BASE_MODEL", "RISK_ADAPTER_DIR", "MODAL_APP_NAME", "MODAL_SECRET_NAME", "MODAL_GPU", "MODAL_DEVICE",
        "MODAL_DTYPE", "MODAL_SCALEDOWN_SECONDS")


def _config() -> dict[str, str]:
    if modal.is_local():
        from dotenv import dotenv_values

        env = dotenv_values(ML / ".env")
    else:
        env = dict(os.environ)
    missing = [key for key in KEYS if not (env.get(key) or "").strip()]
    if missing:
        raise RuntimeError(f"missing deployment settings: {missing}")
    return {key: str(env[key]).strip() for key in KEYS}


CFG = _config()

image = (
    modal.Image.debian_slim(python_version="3.12")
    # Same library versions as ml/uv.lock.
    .uv_pip_install("torch==2.15.0", "transformers==5.27.1", "peft==0.22.0", "fastapi==0.168.0",
                    "pydantic==2.14.4", "pydantic-settings==2.16.4", "safetensors==0.8.0", "huggingface-hub==2.7.0")
    .env({"HF_HOME": "/root/hf", **CFG})
    .run_commands(
        f"python -c \"from huggingface_hub import snapshot_download; snapshot_download('{CFG['RISK_BASE_MODEL']}')\""
    )
    .add_local_dir(ML / CFG["RISK_ADAPTER_DIR"], ADAPTER_IN_IMAGE)
    .add_local_python_source("common", "serve")
)

app = modal.App(CFG["MODAL_APP_NAME"], image=image)


@app.function(
    gpu=CFG["MODAL_GPU"],
    secrets=[modal.Secret.from_name(CFG["MODAL_SECRET_NAME"], required_keys=["RISK_MODEL_TOKEN"])],
    scaledown_window=int(CFG["MODAL_SCALEDOWN_SECONDS"]),
    max_containers=1,  # one warm container is plenty for a demo and caps credit use; extra requests queue
    timeout=120,
)
@modal.asgi_app(label=CFG["MODAL_APP_NAME"])
def web():
    import logging

    from serve.app import create_app
    from serve.model import LoraLabelScorer

    logging.basicConfig(level=logging.INFO, format="%(message)s")
    token = os.environ["RISK_MODEL_TOKEN"]
    if len(token) < 32:
        raise RuntimeError("RISK_MODEL_TOKEN must be at least 32 characters")
    scorer = LoraLabelScorer(CFG["RISK_BASE_MODEL"], ADAPTER_IN_IMAGE, CFG["MODAL_DEVICE"], CFG["MODAL_DTYPE"])
    return create_app(scorer, token)
