// Old exercises store [x,y]. New strokes include their width on the first point.
export function paintInk(ctx, lines) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [color, ...pts] of lines) {
    if (!pts.length) continue;
    ctx.globalCompositeOperation = color ? "source-over" : "destination-out";
    ctx.strokeStyle = color || "black";
    ctx.lineWidth = pts[0][2] ?? (color ? 4 : 30);
    ctx.beginPath();
    const [x,y] = pts[0];
    ctx.moveTo(x,y);
    if (pts.length === 1) ctx.lineTo(x + 0.1,y);
    else for (let i=1; i<pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
}
