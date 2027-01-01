export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Squarified treemap: splits a box into areas proportional to the values while keeping
 * each one as close to a square as possible. Returns boxes in the order of the input.
 */
export function treemap(values: number[], box: Box): Box[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  const out: Box[] = new Array(values.length);
  if (!total || box.w <= 0 || box.h <= 0) return out.fill({ x: box.x, y: box.y, w: 0, h: 0 });

  const scale = (box.w * box.h) / total;
  const items = values.map((v, i) => ({ area: v * scale, i })).sort((a, b) => b.area - a.area);
  let { x, y, w, h } = box;

  const worst = (row: { area: number }[], side: number) => {
    const sum = row.reduce((s, r) => s + r.area, 0);
    const thickness = sum / side;
    return Math.max(...row.map((r) => Math.max(thickness / (r.area / thickness), r.area / thickness / thickness)));
  };

  while (items.length) {
    const side = Math.min(w, h);
    const row = [items.shift()!];
    while (items.length && worst([...row, items[0]], side) <= worst(row, side)) row.push(items.shift()!);

    const thickness = row.reduce((s, r) => s + r.area, 0) / side;
    let offset = 0;
    for (const { area, i } of row) {
      const length = area / thickness;
      out[i] = w >= h ? { x, y: y + offset, w: thickness, h: length } : { x: x + offset, y, w: length, h: thickness };
      offset += length;
    }
    if (w >= h) {
      x += thickness;
      w -= thickness;
    } else {
      y += thickness;
      h -= thickness;
    }
  }
  return out;
}

/** The same treemap with tiles about `k` times wider than tall, which suits tiles that hold a name */
export function wideTreemap(values: number[], box: Box, k: number): Box[] {
  return treemap(values, { x: 0, y: 0, w: box.w / k, h: box.h }).map((b) => ({ x: box.x + b.x * k, y: box.y + b.y, w: b.w * k, h: b.h }));
}
