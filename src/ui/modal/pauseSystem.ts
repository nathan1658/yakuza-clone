import type { MenuItem } from '../MenuList';
import { menuRow } from '../MenuList';
import { el, setText, toggle } from '../dom';
import { formatPlayTime } from '../logic/format';
import { fillDetail, type PauseTabBuilder, type PauseTabEnv } from './pauseTab';

/** 系統: resume, controls, quit to title (press twice). */
export const buildSystem: PauseTabBuilder = (env) => {
  const saveLine = describeSave(env);
  /** Focus handler: landing on any row also cancels a half-confirmed quit. */
  const describe = (zh: string, en: string, line: string) => () => {
    quit.disarm();
    fillDetail(env.detail, zh, en, [line, saveLine]);
  };
  const rows: MenuItem[] = [
    {
      el: menuRow(env.list, '繼續遊戲', 'RESUME'),
      enabled: true,
      activate: () => env.close(),
      focus: describe('繼續遊戲', 'RESUME', '返回銅鑼灣。'),
    },
    {
      el: menuRow(env.list, '操作說明', 'CONTROLS'),
      enabled: true,
      activate: () => env.showControls(),
      focus: describe('操作說明', 'CONTROLS', '睇返所有按鍵同戰鬥心得。'),
    },
  ];
  // menuRow appends as it creates, so the quit row is built last to sit last.
  const quit = quitRow(env, describe('返回標題', 'QUIT TO TITLE', '返回標題畫面。未儲存嘅進度會冇咗。'));
  return [...rows, quit.item];
};

/** Quitting loses progress since the last save, so it takes two presses. */
function quitRow(env: PauseTabEnv, focus: () => void): { item: MenuItem; disarm(): void } {
  const row = menuRow(env.list, '返回標題', 'QUIT TO TITLE', '');
  const sub = el('span', 'yk-row-sub', row);
  let armed = false;
  const arm = (on: boolean) => {
    armed = on;
    toggle(row, 'is-armed', on);
    setText(sub, on ? '再撳一次確認 ・ 未儲存嘅進度會冇咗' : '');
  };
  return {
    disarm: () => arm(false),
    item: {
      el: row,
      enabled: true,
      focus,
      activate: () => {
        if (!armed) {
          arm(true);
          return;
        }
        arm(false);
        return env.ctx.state.transition('title');
      },
    },
  };
}

function describeSave(env: PauseTabEnv): string {
  const meta = env.ctx.save.getMeta();
  const played = `遊戲時間 ${formatPlayTime(env.ctx.save.playTimeSec)}`;
  if (!meta) return `${played} ・ 未有存檔`;
  return `${played} ・ 上次存檔：${meta.chapterZh} ・ ${meta.locationZh}`;
}
