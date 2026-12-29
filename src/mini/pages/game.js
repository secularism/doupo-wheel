import { houseReport } from '../../story/school.js';
import { Session } from '../../engine/session.ts';
import { Life } from '../../engine/life.ts';
import { B, realm, titleAt } from '../../engine/stats.ts';
import { endingSummary, lineageOf, MARK_LABELS } from '../../engine/heritage.ts';
import { worldReport } from '../../engine/world.ts';
const key = 'wheel.mini.41';
Page({
  data: { busy: true, result: '' },
  onReady() {
    try {
      this.session = new Session(wx.getStorageSync(key) || wx.getStorageSync('wheel.mini.40') || undefined);
      this.display();
    } catch {
      this.setData({ busy: false, saved: '记录不可用，重开会覆盖', action: '重新开始' });
    }
  },
  display(outcome) {
    const { actor: s, event, round } = this.session.view();
    this.setData({
      busy: false,
      summary: s.ended ? endingSummary(s, realm(s), B(s)) : null,
      selected: '',
      inherited: s.mark ? s.mark + ' · ' + MARK_LABELS[s.mark] : '',
      actor: [s.route, s.age != null ? s.age + '岁' : '', realm(s)].filter(Boolean).join(' · ') || '万世轮回',
      round,
      title: outcome?.title || event?.title || '此生终章',
      story: s.year == null ? '此世初启' : titleAt(s).slice(0, 2).join(' · '),
      action: '下一步',
      next: event ? event.title : '再入轮回',
      result: s.ending || (outcome ? outcome.label + ' · ' + outcome.effect : '机缘待揭'),
    });
    this.persist();
  },
  persist() {
    try {
      wx.setStorageSync(key, this.session.save());
      this.setData({ saved: `已存 · 第${this.data.round}轮` });
    } catch {
      this.setData({ saved: '存档失败' });
    }
  },
  step() {
    if (this.data.busy) return;
    if (!this.session) return this.restart();
    if (this.data.summary) return;
    this.display(this.session.advanceRandom(this.data.round));
  },
  selectMark(event) {
    const name = event.currentTarget.dataset.name;
    if (this.data.summary?.options.some((option) => option.name === name)) this.setData({ selected: name });
  },
  inherit() {
    const { summary, selected } = this.data;
    if (!summary || !summary.options.some((option) => option.name === selected)) return;
    const s = this.session.view().actor;
    if (!s.ended) return;
    this.session = new Session(new Life(undefined, selected, s.ending, lineageOf(s)).pack());
    this.display();
  },
  restart() {
    if (this.data.busy || this.data.summary) return;
    wx.showModal({
      title: '重新开始',
      content: '重开将替换当前进度。',
      success: ({ confirm }) => {
        if (!confirm || this.data.summary) return;
        const previous = this.session?.save();
        this.session = new Session(new Life(undefined, previous?.mark, previous?.past, previous?.ancestry).pack());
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
