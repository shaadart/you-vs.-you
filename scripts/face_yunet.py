"""Benchmark YuNet on downscaled RGBA frames supplied by face_bench.mjs."""

import base64
import hashlib
import json
import sys
from pathlib import Path
from time import perf_counter

import numpy as np
import onnxruntime as ort

MODEL_SHA256 = "ebafce4e3c118d6554634be5c27ab333b4c047a9a8c3faf1d7cf93101c22f0f0"


def detect(session, frame):
    w, h = frame["w"], frame["h"]
    pixels = np.frombuffer(base64.b64decode(frame["rgba"]), dtype=np.uint8).reshape(h, w, 4)
    bgr = np.zeros((1, 3, (h + 31) // 32 * 32, (w + 31) // 32 * 32), dtype=np.float32)
    bgr[0, :, :h, :w] = pixels[:, :, 2::-1].transpose(2, 0, 1)
    started = perf_counter()
    result = dict(
        zip((o.name for o in session.get_outputs()), session.run(None, {"input": bgr}), strict=True)
    )
    best = None
    # YuNet predicts at three strides. The highest scoring face is enough for this single-face bench.
    for stride in (8, 16, 32):
        cls = result[f"cls_{stride}"][0, :, 0]
        obj = result[f"obj_{stride}"][0, :, 0]
        scores = np.sqrt(np.clip(cls, 0, 1) * np.clip(obj, 0, 1))
        i = int(scores.argmax())
        score = float(scores[i])
        if score < 0.6 or (best and score <= best["score"]):
            continue
        row, col = divmod(i, bgr.shape[3] // stride)
        dx, dy, log_w, log_h = result[f"bbox_{stride}"][0, i]
        bw, bh = np.exp([log_w, log_h]) * stride
        x, y = (col + dx) * stride - bw / 2, (row + dy) * stride - bh / 2
        landmarks = (result[f"kps_{stride}"][0, i].reshape(5, 2) + [col, row]) * stride
        best = dict(
            x=float(x),
            y=float(y),
            w=float(bw),
            h=float(bh),
            score=score,
            landmarks=landmarks.tolist(),
        )
    return {"box": best, "ms": (perf_counter() - started) * 1000}


def main():
    model = Path(sys.argv[1]).read_bytes()
    if hashlib.sha256(model).hexdigest() != MODEL_SHA256:
        raise SystemExit("unexpected YuNet model checksum; use face_detection_yunet_2026may.onnx")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    session = ort.InferenceSession(model, options, providers=["CPUExecutionProvider"])
    print(json.dumps([detect(session, frame) for frame in json.load(sys.stdin)]))


if __name__ == "__main__":
    main()
