"""
Module C — Feature Engineering
Converts 21 MediaPipe hand landmarks into a rich geometric feature vector.
"""
import math
import numpy as np


# ─── MediaPipe landmark indices ──────────────────────────────────────────────
WRIST = 0
THUMB_CMC, THUMB_MCP, THUMB_IP, THUMB_TIP = 1, 2, 3, 4
INDEX_MCP, INDEX_PIP, INDEX_DIP, INDEX_TIP = 5, 6, 7, 8
MIDDLE_MCP, MIDDLE_PIP, MIDDLE_DIP, MIDDLE_TIP = 9, 10, 11, 12
RING_MCP, RING_PIP, RING_DIP, RING_TIP = 13, 14, 15, 16
PINKY_MCP, PINKY_PIP, PINKY_DIP, PINKY_TIP = 17, 18, 19, 20


def _dist(a, b) -> float:
    return math.sqrt((a["x"] - b["x"]) ** 2 + (a["y"] - b["y"]) ** 2)


def _angle(a, b, c) -> float:
    """Angle at vertex b between rays b->a and b->c (degrees)."""
    ax, ay = a["x"] - b["x"], a["y"] - b["y"]
    cx, cy = c["x"] - b["x"], c["y"] - b["y"]
    dot = ax * cx + ay * cy
    mag = math.sqrt(ax**2 + ay**2) * math.sqrt(cx**2 + cy**2)
    if mag < 1e-6:
        return 0.0
    return math.degrees(math.acos(max(-1, min(1, dot / mag))))


def _finger_open(lm, tip, pip, mcp, wrist_scale: float) -> bool:
    """Finger is open if tip is further from wrist than PIP."""
    d_tip = _dist(lm[tip], lm[WRIST])
    d_pip = _dist(lm[pip], lm[WRIST])
    return d_tip > d_pip * 1.1


def _normalise_landmarks(lm: list) -> list:
    """Scale landmarks so wrist→middle_mcp = 1.0."""
    ref = _dist(lm[WRIST], lm[MIDDLE_MCP])
    if ref < 1e-6:
        ref = 1.0
    return [{**p, "x": (p["x"] - lm[WRIST]["x"]) / ref,
                   "y": (p["y"] - lm[WRIST]["y"]) / ref} for p in lm]


def compute_features(landmarks: list) -> dict:
    """
    Given 21 raw landmarks (from HandExtractor), compute the full feature dict.
    """
    lm = landmarks  # shorthand

    # ── Normalise ──
    n = _normalise_landmarks(lm)

    # ── Finger open/closed states ──
    thumb_open  = _dist(n[THUMB_TIP], n[INDEX_MCP]) > _dist(n[THUMB_IP], n[INDEX_MCP])
    index_open  = _finger_open(n, INDEX_TIP, INDEX_PIP, INDEX_MCP, 1)
    middle_open = _finger_open(n, MIDDLE_TIP, MIDDLE_PIP, MIDDLE_MCP, 1)
    ring_open   = _finger_open(n, RING_TIP, RING_PIP, RING_MCP, 1)
    pinky_open  = _finger_open(n, PINKY_TIP, PINKY_PIP, PINKY_MCP, 1)

    # ── Key distances (normalised) ──
    thumb_index_dist   = _dist(n[THUMB_TIP], n[INDEX_TIP])
    thumb_middle_dist  = _dist(n[THUMB_TIP], n[MIDDLE_TIP])
    index_middle_dist  = _dist(n[INDEX_TIP], n[MIDDLE_TIP])
    index_ring_dist    = _dist(n[INDEX_TIP], n[RING_TIP])
    middle_ring_dist   = _dist(n[MIDDLE_TIP], n[RING_TIP])
    ring_pinky_dist    = _dist(n[RING_TIP], n[PINKY_TIP])
    index_pinky_dist   = _dist(n[INDEX_TIP], n[PINKY_TIP])

    # ── Angles ──
    thumb_index_angle  = _angle(n[THUMB_TIP], n[WRIST], n[INDEX_TIP])
    index_middle_angle = _angle(n[INDEX_TIP], n[MIDDLE_MCP], n[MIDDLE_TIP])
    # U vs V discriminator: angle between index and middle finger vectors
    uv_spread = _angle(n[INDEX_TIP], n[INDEX_MCP], n[MIDDLE_TIP])

    # ── Palm geometry ──
    palm_width  = _dist(n[INDEX_MCP], n[PINKY_MCP])
    palm_height = _dist(n[WRIST], n[MIDDLE_MCP])
    aspect_ratio = palm_width / (palm_height + 1e-6)

    # ── Finger fold (how close tips are to palm) ──
    finger_fold = (
        _dist(n[INDEX_TIP], n[INDEX_MCP]) +
        _dist(n[MIDDLE_TIP], n[MIDDLE_MCP]) +
        _dist(n[RING_TIP], n[RING_MCP]) +
        _dist(n[PINKY_TIP], n[PINKY_MCP])
    ) / 4

    # ── Wrist angle (hand tilt) ──
    wrist_angle = math.degrees(math.atan2(
        n[MIDDLE_MCP]["y"] - n[WRIST]["y"],
        n[MIDDLE_MCP]["x"] - n[WRIST]["x"]
    ))

    # ── C vs O: ring closure (thumb-to-index gap relative to palm) ──
    co_closure = thumb_index_dist / (palm_width + 1e-6)

    # ── Compactness (A/S/E): all tips near palm center? ──
    palm_cx = sum(n[i]["x"] for i in [INDEX_MCP, MIDDLE_MCP, RING_MCP, PINKY_MCP]) / 4
    palm_cy = sum(n[i]["y"] for i in [INDEX_MCP, MIDDLE_MCP, RING_MCP, PINKY_MCP]) / 4
    compactness = sum(
        math.sqrt((n[t]["x"] - palm_cx)**2 + (n[t]["y"] - palm_cy)**2)
        for t in [INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP]
    ) / 4

    return {
        # Finger binary states
        "thumb_open": thumb_open,
        "index_open": index_open,
        "middle_open": middle_open,
        "ring_open": ring_open,
        "pinky_open": pinky_open,
        "fingers_open_count": sum([index_open, middle_open, ring_open, pinky_open]),

        # Distances
        "thumb_index_dist": round(thumb_index_dist, 4),
        "thumb_middle_dist": round(thumb_middle_dist, 4),
        "index_middle_dist": round(index_middle_dist, 4),
        "index_ring_dist": round(index_ring_dist, 4),
        "middle_ring_dist": round(middle_ring_dist, 4),
        "ring_pinky_dist": round(ring_pinky_dist, 4),
        "index_pinky_dist": round(index_pinky_dist, 4),

        # Angles
        "thumb_index_angle": round(thumb_index_angle, 2),
        "index_middle_angle": round(index_middle_angle, 2),
        "uv_spread": round(uv_spread, 2),

        # Palm
        "palm_width": round(palm_width, 4),
        "palm_height": round(palm_height, 4),
        "aspect_ratio": round(aspect_ratio, 4),

        # Discrimination
        "finger_fold": round(finger_fold, 4),
        "wrist_angle": round(wrist_angle, 2),
        "co_closure": round(co_closure, 4),
        "compactness": round(compactness, 4),
    }


def feature_vector(features: dict) -> list:
    """Return a flat numeric list suitable for XGBoost."""
    booleans = ["thumb_open", "index_open", "middle_open", "ring_open", "pinky_open"]
    bool_vals = [int(features[k]) for k in booleans]
    numeric_keys = [
        "fingers_open_count",
        "thumb_index_dist", "thumb_middle_dist", "index_middle_dist",
        "index_ring_dist", "middle_ring_dist", "ring_pinky_dist", "index_pinky_dist",
        "thumb_index_angle", "index_middle_angle", "uv_spread",
        "palm_width", "palm_height", "aspect_ratio",
        "finger_fold", "wrist_angle", "co_closure", "compactness",
    ]
    return bool_vals + [features[k] for k in numeric_keys]
