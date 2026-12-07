"""Room shapes with curved sides (0.15.2).

A room corner is [x, y] in % of the plan, optionally [x, y, open] (1 = the side to the next corner is open, no wall) and
[x, y, open, bulge]: the side to the next corner is an arc (bulge = the arc's height / half the side's length, as CAD
"bulge"; 0 = straight, ±1 = a half circle). Everything that works with room shapes uses them flattened into short
straight pieces (flat_shape); only the Editor draws and edits the arcs. Same rules as src/shared/shape-arc.js.
"""

from __future__ import annotations

import math
from typing import Any


def _arc_pts(a: tuple[float, float], b: tuple[float, float], bulge: float, n: int = 12) -> list[tuple[float, float]]:
    dx, dy = b[0] - a[0], b[1] - a[1]
    c = math.hypot(dx, dy)
    if not bulge or c < 1e-9:
        return []
    bulge = max(-1.0, min(1.0, bulge))
    h = c / 2
    s = bulge * h
    nx, ny = -dy / c, dx / c
    apex = ((a[0] + b[0]) / 2 + nx * s, (a[1] + b[1]) / 2 + ny * s)
    r = (h * h + s * s) / (2 * abs(s))
    sg = 1 if s > 0 else -1
    cx, cy = apex[0] - nx * sg * r, apex[1] - ny * sg * r
    th = 4 * math.atan(abs(bulge))
    a0 = math.atan2(a[1] - cy, a[0] - cx)

    def at(ang: float) -> tuple[float, float]:
        return cx + r * math.cos(ang), cy + r * math.sin(ang)

    m1, m2 = at(a0 + th / 2), at(a0 - th / 2)
    d = -1 if math.hypot(m2[0] - apex[0], m2[1] - apex[1]) < math.hypot(m1[0] - apex[0], m1[1] - apex[1]) else 1
    k = max(4, round(n * th / math.pi))
    return [at(a0 + d * th * i / k) for i in range(1, k)]


def has_arcs(pts: Any) -> bool:
    return isinstance(pts, list) and any(isinstance(p, (list, tuple)) and len(p) > 3 and p[3] for p in pts)


def flat_shape(pts: Any, ratio: float = 1.0) -> Any:
    """The shape as straight pieces (arcs → short lines, open-edge flags carried along). Straight shapes unchanged."""
    if not has_arcs(pts):
        return pts
    r = ratio or 1.0
    out: list[list[float]] = []
    n = len(pts)
    for i, p in enumerate(pts):
        q = pts[(i + 1) % n]
        flag = [1] if len(p) > 2 and p[2] else []
        out.append([p[0], p[1], *flag])
        bulge = float(p[3]) if len(p) > 3 and p[3] else 0.0
        for x, y in _arc_pts((p[0], p[1] / r), (q[0], q[1] / r), bulge):
            out.append([round(min(100.0, max(0.0, x)), 3), round(min(100.0, max(0.0, y * r)), 3), *flag])
    return out


def shape_area_pct2(pts: Any, ratio: float = 1.0) -> float:
    """Area in "% × %" of the plan (shoelace on the flattened shape)."""
    f = flat_shape(pts, ratio) or []
    s = 0.0
    for i, p in enumerate(f):
        q = f[(i + 1) % len(f)]
        s += p[0] * q[1] - q[0] * p[1]
    return abs(s) / 2


def area_m2(pts: Any, plan: dict[str, Any]) -> float | None:
    """A room's floor area in m² from its shape and the plan's measurement; None when the plan isn't measured."""
    w, h = plan.get("image_width"), plan.get("image_height")
    mx, my = plan.get("metres_per_px_x"), plan.get("metres_per_px_y")
    if not (isinstance(pts, list) and len(pts) >= 3 and w and h and mx and my):
        return None
    a = shape_area_pct2(pts, w / h) * (w / 100.0) * (h / 100.0) * mx * my
    return round(a, 1) if a < 10 else round(a)


def union_area_m2(polys: list[Any], width: float, height: float, mx: float, my: float, step_m: float = 0.05) -> float | None:
    """The floor area covered by several rooms, each spot counted once (open-plan overlaps): scan lines every
    `step_m` (5 cm) across the floor; on each line the rooms' spans are merged and measured exactly."""
    if not (polys and width and height and mx and my):
        return None
    ratio = width / height
    flat = []
    for pts in polys:
        f = flat_shape(pts, ratio)
        if isinstance(f, list) and len(f) >= 3:
            # in metres
            flat.append([(p[0] / 100.0 * width * mx, p[1] / 100.0 * height * my) for p in f])
    if not flat:
        return None
    y0 = min(y for f in flat for _, y in f)
    y1 = max(y for f in flat for _, y in f)
    total = 0.0
    n = max(1, int((y1 - y0) / step_m))
    dy = (y1 - y0) / n
    for i in range(n):
        y = y0 + (i + 0.5) * dy
        spans: list[tuple[float, float]] = []
        for f in flat:
            xs = []
            for j, (ax, ay) in enumerate(f):
                bx, by = f[(j + 1) % len(f)]
                if (ay <= y < by) or (by <= y < ay):
                    xs.append(ax + (y - ay) * (bx - ax) / (by - ay))
            xs.sort()
            spans.extend((xs[k], xs[k + 1]) for k in range(0, len(xs) - 1, 2))
        spans.sort()
        cur_a = cur_b = None
        for a, b in spans:
            if cur_b is None or a > cur_b:
                if cur_b is not None:
                    total += cur_b - cur_a
                cur_a, cur_b = a, b
            else:
                cur_b = max(cur_b, b)
        if cur_b is not None:
            total += cur_b - cur_a
    return total * dy
