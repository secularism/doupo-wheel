import { decode } from './save.js';

export const MANUAL_SLOTS = 6;
export const BACKUP_SLOTS = 3;
export const CURRENT_SAVE_KEY = 'doupo.41.save';
export const PREVIOUS_SAVE_KEY = 'doupo.40.save';
const VAULT_KEY = 'doupo.vault.1';
export const RECOVERY_KEY = 'doupo.save.recovery';

export class SaveVault {
  constructor(storage, now = () => new Date().toISOString()) {
    this.storage = storage;
    this.now = now;
  }

  read() {
    const raw = this.storage.getItem(VAULT_KEY);
    if (!raw) return { version: 1, manual: Array(MANUAL_SLOTS).fill(null), backups: [] };
    const data = JSON.parse(raw);
    const validEntry = (entry) =>
      entry === null ||
      (entry &&
        typeof entry.text === 'string' &&
        entry.text.length <= 4000000 &&
        typeof entry.name === 'string' &&
        entry.name.length <= 40 &&
        typeof entry.at === 'string' &&
        Number.isFinite(Date.parse(entry.at)));
    if (
      data?.version !== 1 ||
      !Array.isArray(data.manual) ||
      data.manual.length !== MANUAL_SLOTS ||
      !data.manual.every(validEntry) ||
      !Array.isArray(data.backups) ||
      data.backups.length > BACKUP_SLOTS ||
      !data.backups.every((entry) => entry !== null && validEntry(entry))
    ) {
      throw Error('存档架格式损坏，原记录未覆盖');
    }
    return data;
  }

  write(data) {
    this.storage.setItem(VAULT_KEY, JSON.stringify(data));
  }

  entry(text, name) {
    decode(text);
    return { text, name: String(name).trim().slice(0, 40) || '未命名存档', at: this.now() };
  }

  checkSlot(index) {
    if (!Number.isInteger(index) || index < 0 || index >= MANUAL_SLOTS) throw Error('档位无效');
  }

  saveSlot(index, text, name) {
    this.checkSlot(index);
    const data = this.read();
    data.manual[index] = this.entry(text, name);
    this.write(data);
  }

  removeSlot(index) {
    this.checkSlot(index);
    const data = this.read();
    data.manual[index] = null;
    this.write(data);
  }

  backup(text, name = '自动备份') {
    const data = this.read();
    if (data.backups[0]?.text === text) return;
    const entry = this.entry(text, name);
    data.backups.unshift(entry);
    data.backups = data.backups.slice(0, BACKUP_SLOTS);
    this.write(data);
  }

  replaceCurrent(text, previous, reason = '载入前备份') {
    const parsed = decode(text);
    if (previous && previous !== text) {
      let valid = true;
      try {
        decode(previous);
      } catch {
        valid = false;
      }
      if (valid) this.backup(previous, reason);
      else this.storage.setItem(RECOVERY_KEY, previous);
    }
    // If backup storage fails, replacement must not proceed.
    this.storage.setItem(CURRENT_SAVE_KEY, text);
    return parsed;
  }
}
