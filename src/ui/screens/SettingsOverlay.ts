import type { IInputManager, InputAction } from '../../core/types';
import type { Host } from '../Host';
import type { Modal } from '../Modal';
import { MenuList } from '../MenuList';
import { el, take } from '../dom';
import { buildSettings } from '../modal/pauseSettings';

const CLOSE: readonly InputAction[] = ['cancel', 'pause'];

/** The settings tab on its own, for the title screen. */
export class SettingsOverlay implements Modal {
  private readonly menu: MenuList;
  private root: HTMLDivElement | null = null;

  constructor(private readonly host: Host, private readonly parent: HTMLElement) {
    this.menu = new MenuList(host.ctx.audio);
  }

  open(): void {
    if (this.root) return;
    const { ctx, modals } = this.host;
    const root = el('div', 'yk-screen yk-settings', this.parent);
    const card = el('div', 'yk-settings-card', root);
    const head = el('div', 'yk-controls-head', card);
    el('span', 'yk-controls-title', head, '設定');
    el('span', 'yk-controls-title-en', head, 'SETTINGS');
    const body = el('div', 'yk-settings-body', card);
    const list = el('div', 'yk-pause-list', body);
    const detail = el('div', 'yk-pause-detail', body);
    el('div', 'yk-hint yk-pause-back', card, `[${ctx.input.getLabel('cancel')}] 返回`).addEventListener('click', () => this.close());
    this.menu.setItems(buildSettings({
      ctx, list, detail,
      refresh: () => {},
      close: () => this.close(),
      select: (i) => this.menu.select(i, true),
      pin: { id: null },
      showControls: () => {},
    }), 0);
    this.root = root;
    modals.push(this);
    ctx.audio.playSfx('ui_open');
  }

  update(_dt: number, input: IInputManager | null): void {
    if (!input) return;
    if (CLOSE.filter((a) => take(input, a)).length > 0) {
      this.close();
      return;
    }
    if (this.menu.handleInput(input)) return;
    const dir = take(input, 'menuLeft') ? -1 : take(input, 'menuRight') ? 1 : 0;
    if (dir !== 0) this.menu.horizontal(dir);
  }

  private close(): void {
    this.root?.remove();
    this.root = null;
    this.host.modals.remove(this);
    this.host.ctx.audio.playSfx('ui_close');
  }
}
