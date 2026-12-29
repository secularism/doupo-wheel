import { createRoot } from 'react-dom/client';
import { createPortal, flushSync } from 'react-dom';
import type { ActionPromptData, DashboardData, recentEvents } from './view-model.ts';

const element = (id: string) => document.getElementById(id)!;
const header = createRoot(element('head'));
const prompt = createRoot(element('upcoming'));

type Events = ReturnType<typeof recentEvents>;

function Profile({ data, generation }: { data: DashboardData; generation: number }) {
  const { identity, age, realm, progress, energy, features, stats, training } = data;
  if (data.opening)
    return (
      <>
        <div className="section-line">
          <h2>第 {generation} 世</h2>
          <span />
        </div>
        <div className="identity">
          <strong>{data.birth[0][1] ? '命途初显' : '此生未定'}</strong>
        </div>
        <dl className="birth">
          {data.birth.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd className={value ? '' : 'pending'}>{value || '未揭晓'}</dd>
            </div>
          ))}
        </dl>
        {features[0]?.startsWith('前世印记') && (
          <div id="skills">
            <span>{features[0]}</span>
          </div>
        )}
      </>
    );
  return (
    <>
      <div className="section-line">
        <h2>第 {generation} 世</h2>
        <span>{age}</span>
      </div>
      <div className="identity">
        <strong>{identity}</strong>
        <span>{realm}</span>
      </div>
      {realm ? (
        <>
          <div className="energy">
            <span>{energy}</span>
            <span>{Math.floor(parseFloat(progress))}%</span>
          </div>
          <div className="track">
            <div style={{ width: progress }} />
          </div>
          <div className="training">{training}</div>
        </>
      ) : (
        <div className="training">{energy || '入世后揭晓境界与修为'}</div>
      )}
      <dl className="attributes">
        {stats.map(([name, value]) => (
          <div key={name} className={name === '暗伤' && value !== '0 层' ? 'wounded' : ''}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {features.length > 0 && (
        <div id="skills">
          {features.slice(0, 6).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
          {features.length > 3 && (
            <button
              className={features.length > 6 ? '' : 'compact-link'}
              onClick={() => element('profile').click()}
            >
              更多 ›
            </button>
          )}
        </div>
      )}
    </>
  );
}

function Story({ date, arc, period, plot, opening }: DashboardData) {
  if (opening)
    return (
      <>
        <div className="section-line">
          <h2>岁月流转</h2>
        </div>
        <p>人族争朝夕，魔兽历百年。出身决定每次闭关的时长，境界越高，寿元越长。</p>
      </>
    );
  return (
    <>
      <div className="section-line">
        <h2>{period || '天下大势'}</h2>
      </div>
      {date && <div className="date">{date}</div>}
      <strong>{arc}</strong>
      <p>{plot}</p>
    </>
  );
}

function Recent({ events }: { events: Events }) {
  if (!events.length)
    return (
      <>
        <div className="section-line">
          <h2>轮回之道</h2>
        </div>
        <ol className="guide">
          <li>
            <strong>入世</strong>随机降生，身负两种先天命格。
          </li>
          <li>
            <strong>历劫</strong>点击下一步，修行、奇遇与险劫自动结算。
          </li>
          <li>
            <strong>传承</strong>一世落幕，亲选一枚印记带入来世。
          </li>
        </ol>
      </>
    );
  return (
    <>
      <div className="section-line">
        <h2>最近纪事</h2>
        <button onClick={() => element('journal').click()}>查看全部 ›</button>
      </div>
      <ol className="events">
        {events.map(({ time, title, result }, i) => (
          <li key={i} className={title.startsWith('险劫') ? 'wounded' : ''}>
            <time>{time}</time>
            <span title={title}>{title}</span>
            <strong title={result}>{result}</strong>
          </li>
        ))}
      </ol>
    </>
  );
}

export function renderDashboard(data: DashboardData, events: Events, generation: number) {
  flushSync(() =>
    header.render(
      <>
        <Profile data={data} generation={Math.max(1, generation)} />
        {createPortal(<Story {...data} />, element('story'))}
        {createPortal(<Recent events={events} />, element('recent'))}
        {createPortal(data.effect, element('effect'))}
      </>,
    ),
  );
}
export function renderAction({ heading, hint, action }: ActionPromptData) {
  const risk = Boolean(hint);
  flushSync(() =>
    prompt.render(
      <>
        <div className={risk ? 'preview danger' : 'preview'}>
          <span>{risk ? hint : action === '下一步' ? '下一幕' : '此生已结'}</span>
          <strong id="sceneTitle">{heading}</strong>
        </div>
        {createPortal(
          <>
            {action}
            <span aria-hidden="true">›</span>
          </>,
          element('dial'),
        )}
      </>,
    ),
  );
}
