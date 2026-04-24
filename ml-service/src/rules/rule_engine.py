"""
Module — Rule Engine (Static Branch)
Deterministic geometric sign classification for clearly separable ASL letters.
Returns a label + confidence + evidence dict.
"""


# ─── Thresholds (seeded defaults, can be overridden from threshold_configs) ──
DEFAULT_THRESHOLDS = {
    "uv_spread_threshold": 25.0,       # degrees — index/middle spread angle
    "co_curvature_threshold": 0.52,    # co_closure ratio
    "finger_fold_threshold": 0.38,     # normalised tip-to-MCP distance
    "thumb_index_close": 0.25,         # normalised dist (O, D)
    "compactness_fist": 0.30,          # low = tight fist (A, S, E)
}


class RuleEngine:
    def __init__(self, thresholds: dict = None):
        self.t = {**DEFAULT_THRESHOLDS, **(thresholds or {})}

    def classify(self, features: dict) -> dict:
        """
        Returns:
          label       : str | None
          confidence  : float (0-1, rule-derived certainty estimate)
          evidence    : dict (key features used)
        """
        f = features
        t = self.t

        ti  = f["thumb_open"]
        ii  = f["index_open"]
        mi  = f["middle_open"]
        ri  = f["ring_open"]
        pi  = f["pinky_open"]
        uv  = f["uv_spread"]
        fol = f["finger_fold"]
        co  = f["co_closure"]
        cmp = f["compactness"]
        tid = f["thumb_index_dist"]
        imd = f["index_middle_dist"]
        ang = f["thumb_index_angle"]

        # ── B: all four fingers up & together, thumb folded ──
        if ii and mi and ri and pi and not ti and imd < 0.25:
            return self._result("B", 0.92, {"index_middle_dist": imd, "thumb_open": ti})

        # ── L: index + thumb open, rest folded ──
        if ti and ii and not mi and not ri and not pi and ang > 45:
            return self._result("L", 0.90, {"thumb_index_angle": ang})

        # ── Y: thumb + pinky open, index/middle/ring folded ──
        if ti and not ii and not mi and not ri and pi:
            return self._result("Y", 0.88, {"thumb_open": ti, "pinky_open": pi})

        # ── W: index + middle + ring open, pinky + thumb folded ──
        if not ti and ii and mi and ri and not pi and imd < 0.35:
            return self._result("W", 0.85, {"fingers_open_count": f["fingers_open_count"]})

        # ── U vs V (and catch false Ks): index + middle open, ring/pinky folded ──
        if ii and mi and not ri and not pi:
            # Differentiate K: K has thumb explicitly up between index/middle,
            # so thumb is very close to index tip compared to V where thumb is folded over palm
            if ti and tid < 0.4 and ang < 40:
                return self._result("K", 0.76, {"thumb_index_dist": tid, "thumb_index_angle": ang})
            
            # Otherwise it's U or V
            if uv > t["uv_spread_threshold"]:
                return self._result("V", 0.87, {"uv_spread": uv})
            else:
                return self._result("U", 0.84, {"uv_spread": uv})

        # ── D: index open, thumb close to middle tip, rest folded ──
        if ii and not mi and not ri and not pi and tid < t["thumb_index_close"] * 1.5:
            return self._result("D", 0.82, {"index_open": ii, "thumb_index_dist": tid})

        # ── G: index + thumb pointing sideways, parallel to each other, rest folded ──
        if ti and ii and not mi and not ri and not pi and ang <= 45:
            return self._result("G", 0.80, {"thumb_index_angle": ang})

        # ── I: pinky only open ──
        if not ii and not mi and not ri and pi and not ti:
            return self._result("I", 0.86, {"pinky_open": pi})

        # ── O: all fingers curved, thumb touching index ──
        if tid < t["thumb_index_close"] and co < t["co_curvature_threshold"]:
            return self._result("O", 0.83, {"co_closure": co, "thumb_index_dist": tid})

        # ── C: curved open hand, larger gap than O ──
        if (not ii and not mi and not ri and not pi and not ti
                and co > t["co_curvature_threshold"] and co < 0.85):
            return self._result("C", 0.80, {"co_closure": co})

        # ── A / S / E: closed fist variants ──
        if not ii and not mi and not ri and not pi and cmp < t["compactness_fist"]:
            if ti:                           # thumb out → A
                return self._result("A", 0.82, {"thumb_open": ti, "compactness": cmp})
            else:                            # thumb across → S (default fist)
                return self._result("S", 0.78, {"compactness": cmp})

        # ── All five open ──
        if ii and mi and ri and pi and ti and imd < 0.55:
            return self._result("5", 0.85, {"fingers_open_count": f["fingers_open_count"]})

        # ── K handled above with U/V to prevent V false positives ──

        # ── R: index + middle crossed (close together) ──
        if ii and mi and not ri and not pi and not ti and imd < 0.12:
            return self._result("R", 0.78, {"index_middle_dist": imd})

        # ── No confident rule match ──
        return self._result(None, 0.0, {})

    def update_thresholds(self, thresholds: dict):
        self.t.update(thresholds)

    @staticmethod
    def _result(label, confidence, evidence):
        return {"label": label, "confidence": confidence, "evidence": evidence, "branch": "rule"}
