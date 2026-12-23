/** Where a world point sits on screen, pulled in to the edge when it is out of view. */
export interface EdgePoint {
  x: number;
  y: number;
  /** Off screen: drawn at the edge with an arrow. */
  clamped: boolean;
  /** Direction of the point from the screen centre, radians clockwise from up. */
  angle: number;
}

/**
 * `nx`, `ny` are normalised device coordinates (y up); behind the camera they
 * come out mirrored, so `behind` flips them and always clamps.
 */
export function edgePoint(
  nx: number, ny: number, behind: boolean, w: number, h: number, inset: { x: number; y: number }, out: EdgePoint,
): EdgePoint {
  let dx = (behind ? -nx : nx) * w * 0.5;
  let dy = (behind ? ny : -ny) * h * 0.5;
  const hw = Math.max(1, w * 0.5 - inset.x);
  const hh = Math.max(1, h * 0.5 - inset.y);
  // Dead behind projects to the centre: call that "down".
  if (behind && Math.hypot(dx, dy) < 1) dy = hh;
  const over = Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh);
  out.clamped = behind || over > 1;
  if (out.clamped) {
    dx /= over;
    dy /= over;
  }
  out.x = w * 0.5 + dx;
  out.y = h * 0.5 + dy;
  out.angle = Math.atan2(dx, -dy);
  return out;
}
