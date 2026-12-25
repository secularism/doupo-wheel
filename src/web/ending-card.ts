import type { GameState, HistoryEntry } from '../engine/types.ts';

declare global {
  interface Window {
    WheelFiles?: { save(ext: string, base64: string): void };
  }
}

export function downloadFile(name: string, content: string, type: string): void {
  if (window.WheelFiles) {
    const reader = new FileReader();
    reader.onload = () =>
      window.WheelFiles!.save(
        name.endsWith('.json') ? 'json' : 'txt',
        String(reader.result).split(',')[1],
      );
    reader.onerror = () => alert('导出失败');
    reader.readAsDataURL(new Blob([content], { type }));
    return;
  }
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function downloadImage(name: string, dataUrl: string): void {
  if (window.WheelFiles) {
    window.WheelFiles.save('png', dataUrl.split(',')[1]);
    return;
  }
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
}

export function createEndingCardDataUrl(
  state: GameState,
  livesCount: number,
  ruleLabelText: string,
  report: HistoryEntry,
): string {
  const c = document.createElement('canvas');
  c.width = 840;
  c.height = 1080;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const g = ctx.createLinearGradient(0, 0, 840, 1080);
  g.addColorStop(0, '#243647');
  g.addColorStop(1, '#0b1121');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 840, 1080);
  ctx.strokeStyle = '#be985d';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 784, 1024);
  ctx.strokeRect(37, 37, 766, 1006);
  const line = (text: string, y: number, size: number, color: string) => {
    ctx.font = '600 ' + size + 'px Microsoft YaHei, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, 420, y, 710);
  };
  line('斗 破 苍 穹   ·   万 世 轮 回', 118, 26, '#c1a576');
  line('第 ' + Math.max(1, livesCount) + ' 世', 203, 46, '#ffe2aa');
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(420, 193, 115 + 14 * i, 0, Math.PI * 2);
    ctx.strokeStyle = '#cfa66d29';
    ctx.stroke();
  }
  report.text
    .split('\n')
    .forEach((t, i) =>
      line(
        t,
        327 + i * (state.oldSect ? 76 : 86),
        i === 0 || i === 7 ? 37 : 30,
        i === 0 || i === 7 ? '#ffdda1' : '#d7e2e8',
      ),
    );
  line('万 世 轮 回    /    ' + ruleLabelText, 1000, 20, '#c9a96e');
  return c.toDataURL();
}
