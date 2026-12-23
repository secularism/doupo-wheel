import { createRoot } from 'react-dom/client';
import { createPortal, flushSync } from 'react-dom';
import { useLayoutEffect } from 'react';

type Dashboard = {
  identity: string;
  energy: string;
  progress: string;
  perks: string;
  effect: string;
  features: string[];
  arc: string;
  period: string;
  plot: string;
};
type Prompt = { heading: string; hint: string; action: string };
const element = (id: string) => document.getElementById(id)!;
const header = createRoot(element('head'));
const prompt = createRoot(element('dial'));
function fitBox(id: string, size: number, min = 1.5) {
  const e = document.getElementById(id)!;
  e.style.fontSize = size + 'cqw';
  while (size > min && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) {
    size -= 0.13;
    e.style.fontSize = size + 'cqw';
  }
}

function fitContent(parent: string, child: string, size: number, min: number, step: number) {
  const box = element(parent),
    text = element(child);
  text.style.fontSize = size + 'cqw';
  while (size > min && box.scrollHeight > box.clientHeight + 1) {
    size -= step;
    text.style.fontSize = size + 'cqw';
  }
}
function Profile({ identity, energy, progress, perks, features }: Dashboard) {
  useLayoutEffect(() => {
    fitBox('info', 4.25);
    fitBox('perks', 3.42);
    fitContent('head', 'skills', 3.3, 1.4, 0.12);
  });
  return (
    <>
      <span id="info">
        <span id="ident">{identity}</span>
        <span id="energy">{energy}</span>
      </span>
      <span id="track">
        <span id="progress" style={{ width: progress }} />
      </span>
      <span id="perks">{perks}</span>
      <span id="skills">
        {features.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </span>
    </>
  );
}
function Story({ arc, period, plot }: Dashboard) {
  useLayoutEffect(() => {
    fitBox('chapter', 3.68);
    fitContent('story', 'plot', 3.85, 2.4, 0.1);
  });
  return (
    <>
      <span id="chapter">
        <span id="arc">{arc}</span>
        <span id="when">{period}</span>
      </span>
      <span id="plot">{plot}</span>
    </>
  );
}
function DashboardView(props: Dashboard) {
  useLayoutEffect(() => fitBox('effect', 3.58, 2.4));
  return (
    <>
      <Profile {...props} />
      {createPortal(<Story {...props} />, element('story'))}
      {createPortal(props.effect, element('effect'))}
    </>
  );
}
export function renderDashboard(props: Dashboard) {
  flushSync(() => header.render(<DashboardView {...props} />));
}
export function renderAction({ heading, hint, action }: Prompt) {
  flushSync(() =>
    prompt.render(
      <>
        <strong id="sceneTitle">{heading}</strong>
        <span id="sceneHint">{hint}</span>
        <span id="sceneAction">{action}　›</span>
      </>,
    ),
  );
}
