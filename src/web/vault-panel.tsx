import type { ReactNode } from 'react';
import { inscription } from '../engine/heritage.ts';
import type { BookRecord, GameState } from '../engine/types.ts';
import { decode, revision, ruleLabel, store } from '../platform/save.ts';
import { RECOVERY_KEY, type SaveVault } from '../platform/vault.ts';
import { downloadFile } from './ending-card.ts';
import { saveSummary } from './view-model.ts';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h4>{title}</h4>
      <section>{children}</section>
    </>
  );
}

function ActionRow({ items }: { items: [string, () => void][] }) {
  return (
    <div className="row36">
      {items.map(([label, onClick]) => (
        <button key={label} type="button" onClick={onClick}>
          {label}
        </button>
      ))}
    </div>
  );
}

export interface VaultPanelProps {
  vault: SaveVault;
  roundCount: number;
  savedText: string;
  lifeRev: number;
  book: BookRecord;
  ended: boolean;
  blocked: boolean;
  dumpSave: () => string;
  onExportText: () => void;
  onImportFile: () => void;
  onPreviewLoad: (text: string, name: string) => void;
  onVaultError: (error: Error) => void;
  onRefresh: () => void;
  onShowSummary: () => void;
}

export function VaultPanel(props: VaultPanelProps) {
  const { vault, blocked, lifeRev, book } = props;
  let vaultErrorText = '';
  let manual: ({ text: string; name: string; at: string } | null)[] = [];
  let backups: { text: string; name: string; at: string }[] = [];
  try {
    const data = vault.read();
    manual = data.manual;
    backups = data.backups;
  } catch (err) {
    vaultErrorText = (err instanceof Error ? err.message : String(err)) + '。仍可导出当前进度。';
  }
  const recoveryRaw = store.getItem(RECOVERY_KEY);

  return (
    <>
      <Section title="本机自动续玩">
        {'旧局沿用存档中的规则。每次推进后自动保存。用相同浏览器从原路径打开可自动恢复。移动文件、清理缓存或更换设备前请导出存档。\n当前 ' +
          props.roundCount +
          ' 轮 · ' +
          props.savedText}
      </Section>
      <ActionRow
        items={[
          [
            '导出存档',
            () => downloadFile('万世轮回-' + ruleLabel(lifeRev) + '.json', props.dumpSave(), 'application/json'),
          ],
          ['导入存档', props.onImportFile],
          ['导出纪事', props.onExportText],
        ]}
      />
      <Section title="六个人生档位">档位保存本世、轮回记录和图鉴。载入前会备份当前正式进度。</Section>
      {vaultErrorText ? (
        <p>{vaultErrorText}</p>
      ) : (
        <>
          {manual.map((entry, index) => {
            let summaryText = '';
            let unreadable = false;
            if (entry) {
              try {
                const decoded = decode(entry.text);
                summaryText = saveSummary(decoded, revision(decoded.run), ruleLabel(revision(decoded.run)));
              } catch {
                unreadable = true;
              }
            }
            return (
              <section className="save-slot" key={index}>
                <h4>{'档位 ' + (index + 1) + ' · ' + (entry?.name || '空档位')}</h4>
                {entry &&
                  (unreadable ? (
                    <p>此档位内容无法读取，仍可导出原文件。</p>
                  ) : (
                    <>
                      <p>{summaryText}</p>
                      <small>{new Date(entry.at).toLocaleString()}</small>
                    </>
                  ))}
                <div className="row36">
                  <button
                    type="button"
                    onClick={() => {
                      if (blocked) return alert('原自动存档尚未恢复，请先导出或恢复备份');
                      if (entry && !confirm('覆盖档位 ' + (index + 1) + '？')) return;
                      const name = prompt('为这段人生命名', entry?.name || '第 ' + props.roundCount + ' 轮');
                      if (name === null) return;
                      try {
                        vault.saveSlot(index, props.dumpSave(), name);
                        props.onRefresh();
                      } catch (err) {
                        props.onVaultError(err instanceof Error ? err : new Error(String(err)));
                      }
                    }}
                  >
                    {entry ? '覆盖保存' : '保存到此档'}
                  </button>
                  {entry && (
                    <>
                      <button type="button" onClick={() => props.onPreviewLoad(entry.text, entry.name)}>
                        预览载入
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadFile('万世轮回-档位' + (index + 1) + '.json', entry.text, 'application/json')
                        }
                      >
                        导出此档
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm('删除档位 ' + (index + 1) + '？当前人生不会改变。')) return;
                          try {
                            vault.removeSlot(index);
                            props.onRefresh();
                          } catch (err) {
                            props.onVaultError(err instanceof Error ? err : new Error(String(err)));
                          }
                        }}
                      >
                        删除
                      </button>
                    </>
                  )}
                </div>
              </section>
            );
          })}
          <Section title="最近三次备份">
            每25轮及终局保留检查点，手动载入前也会备份。备份存放在当前浏览器中，重要进度仍建议导出。
          </Section>
          {!backups.length && <p>尚无备份。</p>}
          {backups.map((entry, idx) => (
            <div key={entry.at + '-' + idx}>
              <Section title={entry.name}>{new Date(entry.at).toLocaleString()}</Section>
              <ActionRow
                items={[
                  ['预览恢复', () => props.onPreviewLoad(entry.text, entry.name)],
                  ['导出备份', () => downloadFile('万世轮回-备份.json', entry.text, 'application/json')],
                ]}
              />
            </div>
          ))}
        </>
      )}
      {recoveryRaw && (
        <ActionRow
          items={[
            [
              '导出保留的损坏原记录',
              () => downloadFile('万世轮回-待修复原记录.json', recoveryRaw, 'application/json'),
            ],
          ]}
        />
      )}
      <Section title="操作提示">
        {'点击「下一步」随机揭晓事件。终局后选择一枚印记，确认后进入下一世。\n在「轮回」中可查看最近八世、机缘、天下和图鉴。'}
      </Section>
      {book.history[0]?.ancestry && (
        <Section title="上一世留下的传承">
          {inscription(book.history[0].ancestry) + '\n立志后可回旧山门，游历古祠可寻遗物。'}
        </Section>
      )}
      {props.ended && <ActionRow items={[['人生卡片', props.onShowSummary]]} />}
    </>
  );
}

export function LoadPreviewPanel({
  summary,
  lives,
  seenCount,
  onConfirm,
  onCancel,
}: {
  summary: string;
  lives: number;
  seenCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <>
      <Section title="即将载入">{summary}</Section>
      <Section title="轮回记录">{`已历 ${lives} 世 · 藏品 ${seenCount} 项`}</Section>
      <Section title="替换范围">确认后替换当前人生和轮回记录，已有藏品合并。当前正式进度先存入备份。</Section>
      <ActionRow
        items={[
          ['确认载入并备份', onConfirm],
          ['取消返回', onCancel],
        ]}
      />
    </>
  );
}

export function SaveErrorPanel() {
  return (
    <Section title="已保留原记录">
      可从存档面板导入备份，或点击重开启用新的自动存档。浏览器禁用存储时请手动导出。
    </Section>
  );
}
