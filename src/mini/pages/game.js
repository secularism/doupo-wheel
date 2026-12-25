import { houseReport } from '../../story/school.js';
import { Session } from '../../engine/session.ts';
import { Life } from '../../engine/life.ts';
import { realm, titleAt } from '../../engine/stats.ts';
import { lineageOf } from '../../engine/heritage.ts';
import { worldReport } from '../../engine/world.ts';
import { sectors, drawFace } from '../../render/wheel.js';
const key = 'wheel.mini.41';
Page({
  data: { busy: true, angle: 0, duration: 0, result: '', choices: [] },
  onReady() {
    this.createSelectorQuery()
      .select('#disk')
      .node(({ node }) => {
        this.disk = node;
        try {
          this.session = new Session(
            wx.getStorageSync(key) || wx.getStorageSync('wheel.mini.40') || undefined,
          );
          this.display();
        } catch {
          this.setData({ busy: false, saved: '记录不可用，重开会覆盖', action: '重新开始' });
        }
      })
      .exec();
  },
  onUnload() {
    clearTimeout(this.timer);
  },
  display() {
    const { actor: s, event, round } = this.session.view();
    this.turn = event;
    this.settled = false;
    this.parts = sectors(
      event?.options || [
        { label: '终章', weight: 1 },
        { label: '轮回', weight: 1 },
      ],
    );
    drawFace(this.disk, this.parts);
    this.setData({
      angle: 0,
      duration: 0,
      busy: false,
      actor:
        [s.route, s.age != null ? s.age + '岁' : '', realm(s)].filter(Boolean).join(' · ') || '万世轮回',
      round,
      title: event?.title || '此生终章',
      story: s.year == null ? '命由我定，轮转此生' : titleAt(s).slice(0, 2).join(' · '),
      why: event?.why || '',
      choice: !!event?.choice,
      choices: event?.choice ? event.options : [],
      hub: event?.choice ? '选' : event ? '转' : '终',
      action: event ? '转动轮盘' : '再入轮回',
      result: s.ending || '',
    });
    this.persist();
  },
  persist() {
    try {
      wx.setStorageSync(key, this.session.save());
      this.setData({ saved: `已存 · 第${this.session.view().round}轮` });
    } catch {
      this.setData({ saved: '存档失败' });
    }
  },
  spin() {
    if (this.data.busy) return;
    if (this.settled) return this.display();
    if (!this.turn) return this.restart();
    if (this.turn.choice) return wx.showToast({ title: '请在下方选择', icon: 'none' });
    this.advance();
  },
  pick(e) {
    const { round, index } = e.currentTarget.dataset;
    if (!this.data.busy && !this.settled && this.turn?.choice && Number(round) === this.data.round)
      this.advance(Number(index));
  },
  advance(index) {
    const outcome = this.session.advance(this.data.round, index);
    const part = this.parts[outcome.selected];
    this.persist();
    this.setData({
      busy: true,
      choices: [],
      choice: false,
      duration: 950,
      angle: 1080 - ((part.start + part.end) * 90) / Math.PI,
      hub: '转',
      action: '轮转中',
    });
    this.timer = setTimeout(() => {
      this.settled = true;
      drawFace(this.disk, this.parts, outcome.selected);
      this.setData({
        busy: false,
        hub: '续',
        action: '继续',
        result: part.label + ' · ' + outcome.effect,
      });
    }, 1000);
  },
  restart() {
    if (this.data.busy) return;
    wx.showModal({
      title: '再入轮回',
      content: '重开将替换当前进度，已完成的人生可留下山门传承。',
      success: ({ confirm }) => {
        if (!confirm || this.data.busy) return;
        const s = this.session?.view().actor;
        this.session = s?.ended
          ? new Session(new Life(undefined, '', s.ending, lineageOf(s)).pack())
          : new Session();
        this.display();
      },
    });
  },
  profile() {
    const s = this.session?.view().actor;
    if (s)
      wx.showModal({
        title: '人物',
        content: `${realm(s)}　修为 ${s.exp}\n商金 ${s.silver} · 灵草 ${s.herbs} · 灵丹 ${s.elixirs}\n山门 ${s.sect} 阶 · 弟子 ${s.pupil} 阶\n${s.fires.join('、')}`,
        showCancel: false,
      });
  },
  world() {
    const s = this.session?.view().actor;
    if (s)
      wx.showModal({
        title: '天下',
        content:
          [s.oldSect && houseReport(s.oldSect), s.world && worldReport(s)].filter(Boolean).join('\n') ||
          '尚无故人消息',
        showCancel: false,
      });
  },
});
