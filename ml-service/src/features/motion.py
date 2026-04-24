"""
Module — Motion Analyser
Calculates motion scores from a rolling window of landmark frames.
"""
import math
from collections import deque


class MotionAnalyser:
    def __init__(self, window_size: int = 15):
        self._history: deque = deque(maxlen=window_size)

    def push(self, landmarks: list):
        """Push the latest set of 21 landmarks."""
        self._history.append(landmarks)

    def motion_score(self) -> float:
        """
        Return a 0-1 normalised displacement score based on wrist movement
        and index fingertip path across the recent window.
        Returns 0.0 if insufficient frames.
        """
        if len(self._history) < 3:
            return 0.0

        wrist_disp = 0.0
        tip_disp = 0.0
        for i in range(1, len(self._history)):
            prev, curr = self._history[i - 1], self._history[i]
            wrist_disp += math.sqrt(
                (curr[0]["x"] - prev[0]["x"]) ** 2 +
                (curr[0]["y"] - prev[0]["y"]) ** 2
            )
            tip_disp += math.sqrt(
                (curr[8]["x"] - prev[8]["x"]) ** 2 +
                (curr[8]["y"] - prev[8]["y"]) ** 2
            )

        n = len(self._history) - 1
        return round((wrist_disp + tip_disp) / (2 * n + 1e-6), 4)

    def clear(self):
        self._history.clear()
