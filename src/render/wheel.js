const pace = [88, 89, 90, 90, 91, 91, 92, 92, 93, 93, 94, 94, 95, 96, 97, 98, 99, 100, 102];
const TURN = Math.PI * 2;
const colors = ['#8a4141', '#99622d', '#326655', '#22566a', '#354f7d', '#684a79', '#873e59', '#58652d'];
const rotateIntoTurn = (x) => ((x % TURN) + TURN) % TURN;
function sectors(options) {
  const total = options.reduce((sum, option) => sum + option.weight, 0);
  let sum = 0;
  return options.map((option, index) => {
    const start = (sum / total) * TURN;
    sum += option.weight;
    const end = index === options.length - 1 ? TURN : (sum / total) * TURN;
    let color = colors[index % colors.length];
    if (index === options.length - 1 && color === colors[0]) color = colors[2];
    return { start, end, color, label: option.label, dialLabel: option.dialLabel ?? option.label };
  });
}
function targetSector(parts, angle) {
  const point = rotateIntoTurn(-angle);
  const idx = parts.findIndex((part) => point < part.end);
  return idx < 0 ? parts.length - 1 : idx;
}
function spinDistance(t) {
  const ramp = 0.125;
  const falloff = 3.25;
  const area = ramp / 2 + (1 - ramp) / falloff;
  if (t < ramp) return (t * t) / (2 * ramp * area);
  return (ramp / 2 + ((1 - ramp) * (1 - (1 - (t - ramp) / (1 - ramp)) ** falloff)) / falloff) / area;
}

function radialLines(ctx, text, width, count) {
  if (ctx.measureText(text).width <= width) return [text];
  const lines = [];
  let line = '';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    if (ctx.measureText(line + chars[i]).width > width && line) {
      if (lines.length === count - 1) {
        while (line && ctx.measureText(line + '…').width > width) line = line.slice(0, -1);
        lines.push(line + '…');
        return lines;
      }
      lines.push(line);
      line = '';
    }
    line += chars[i];
  }
  if (line) lines.push(line);
  return lines;
}
function drawFace(canvas, parts, selected = -1) {
  const size = 800;
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = canvas.height = size;
  }
  const ctx = canvas.getContext('2d');
  const side = 1000,
    R = 500;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.scale(size / side, size / side);
  ctx.translate(side / 2, side / 2);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const dim = selected !== -1 && selected !== i;
    const start = part.start - Math.PI / 2;
    const end = part.end - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, start, end);
    ctx.closePath();
    ctx.fillStyle = part.color;
    ctx.fill();
    if (dim) {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.62)';
      ctx.fill();
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(230, 199, 139, 0.38)';
    ctx.stroke();
  }
  if (selected >= 0 && selected < parts.length) {
    const p = parts[selected];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R - 2, p.start - Math.PI / 2, p.end - Math.PI / 2);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffe1a0';
    ctx.stroke();
  }
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const dim = selected !== -1 && selected !== i;
    const step = part.end - part.start;
    const mid = (part.start + part.end) / 2 - Math.PI / 2;
    const caption = part.dialLabel;
    const dense = parts.length >= 32;
    const radius = caption.length <= 3 ? R * 0.74 : R * (dense ? 0.68 : 0.65);
    const band = Math.min(R * 1.15, step * radius);
    const fontSize = Math.min(R * 0.082, dense ? step * R * 0.4 : band * 0.78);
    const usableWidth = caption.length <= 3 ? R * 0.38 : R * (dense ? 0.52 : 0.64);
    ctx.save();
    ctx.rotate(mid);
    ctx.fillStyle = dim ? 'rgba(234, 220, 195, 0.45)' : '#fff8e8';
    ctx.shadowColor = dim ? 'transparent' : 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = dim ? 0 : 4;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (drawFullSectorLabel(ctx, caption, step, R - 10, parts.length)) {
      ctx.restore();
      continue;
    }
    ctx.font = '600 ' + fontSize + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    const maxLines = band >= fontSize * 2.75 && caption.length > 5 ? 2 : 1;
    const lines = radialLines(ctx, caption, usableWidth, maxLines);
    for (let line = 0; line < lines.length; line++) {
      ctx.fillText(lines[line], radius, (line - (lines.length - 1) / 2) * fontSize * 1.08);
    }
    ctx.restore();
  }
}
// 在真实加权扇区内放下整条短签。角度固定，单行和双行选较清晰的一种。
function drawFullSectorLabel(ctx, caption, angle, radius, count) {
  const chars = Array.from(caption);
  if (chars.length <= 3 && angle > 0.16) return false;
  const family = '"Microsoft YaHei","PingFang SC",sans-serif';
  const outer = radius * 0.955,
    inner = radius * 0.32;
  const slope = Math.tan(Math.min(angle / 2, Math.PI / 4)) * 0.93;
  ctx.font = '500 40px ' + family;
  const widthEm = (text) => ctx.measureText(text).width / 40;
  function fit(lines) {
    const width = Math.max(...lines.map(widthEm));
    // 近圆心一端的楔形最窄。给字框与两行间距各留一点余量。
    const size = Math.min(
      radius * 0.078,
      (outer - inner) / width,
      (outer * slope) / (lines.length * 0.59 + width * slope),
    );
    return { lines, size, width };
  }
  let chosen = fit([caption]);
  if (chars.length >= 6) {
    const middle = Math.ceil(chars.length / 2);
    for (let at = Math.max(1, middle - 2); at <= Math.min(chars.length - 1, middle + 2); at++) {
      if ('（【《'.includes(chars[at - 1]) || '，。）、】》！？'.includes(chars[at])) continue;
      const alternative = fit([chars.slice(0, at).join(''), chars.slice(at).join('')]);
      if (alternative.size > chosen.size * (chosen.lines.length === 1 ? 1.045 : 1)) chosen = alternative;
    }
  }
  const { lines, size, width } = chosen;
  const x = Math.min(
    outer - (width * size) / 2,
    Math.max(radius * 0.69, (width * size) / 2 + (size * lines.length * 0.59) / slope),
  );
  ctx.font = '500 ' + size + 'px ' + family;
  lines.forEach((line, i) => ctx.fillText(line, x, (i - (lines.length - 1) / 2) * size * 1.1));
  return true;
}

export { sectors, drawFace, TURN, rotateIntoTurn, pace, spinDistance, targetSector };
