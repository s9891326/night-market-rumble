// Small shared drawing helpers.
export const INK = '#2b1b33';
export const blob = (c, fill, path, lw = 3.5) => {
  c.beginPath(); path(c); c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
};
export const rr = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
export const oval = (x, y, a, b, r = 0) => c => c.ellipse(x, y, a, b, r, 0, 7);
export const poly = pts => c => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };

