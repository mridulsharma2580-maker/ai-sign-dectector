"""
Module — Stabilisation Layer
Sliding-window majority vote over the last N frame predictions.
"""
from collections import deque, Counter


class Stabiliser:
    def __init__(self, window: int = 10, required_votes: int = 7, min_confidence: float = 0.55):
        self.window = window
        self.required_votes = required_votes
        self.min_confidence = min_confidence
        self._buf: deque = deque(maxlen=window)

    def push(self, label: str | None, confidence: float):
        if label and confidence >= self.min_confidence:
            self._buf.append(label)
        else:
            self._buf.append(None)

    def stable_label(self) -> str | None:
        """Return majority label if it meets the vote threshold, else None."""
        if len(self._buf) < self.window:
            return None
        counter = Counter(v for v in self._buf if v is not None)
        if not counter:
            return None
        top_label, top_count = counter.most_common(1)[0]
        if top_count >= self.required_votes:
            return top_label
        return None

    def clear(self):
        self._buf.clear()
