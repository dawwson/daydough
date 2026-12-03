type Status = 'pending' | 'waiting' | 'saving' | 'saved' | 'error';
type Commit = (value: string) => Promise<void>;
type Entry = {
  value: string;
  record: string;
  commit: Commit;
  status: Status;
  error?: string;
  timer?: ReturnType<typeof setTimeout>;
  attempt?: Promise<boolean>;
};

export class DraftSaves {
  private paused = false;
  private entries = new Map<string, Entry>();
  private queues = new Map<string, Promise<boolean>>();
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = (key: string) => this.entries.get(key);

  private publish(key: string, entry?: Entry) {
    if (entry) this.entries.set(key, entry);
    else this.entries.delete(key);
    for (const listener of this.listeners) listener();
  }

  change(key: string, record: string, value: string, commit: Commit, mode: 'auto' | 'compose' | 'manual') {
    if (this.paused) return;
    clearTimeout(this.get(key)?.timer);
    const entry: Entry = { record, value, commit, status: mode === 'compose' ? 'waiting' : 'pending' };
    if (mode === 'auto')
      entry.timer = setTimeout(() => {
        void this.flush(key);
      }, 500);
    this.publish(key, entry);
  }

  flush(key: string): Promise<boolean> {
    if (this.paused) return Promise.resolve(false);
    const entry = this.get(key);
    if (!entry || entry.status === 'saved') return Promise.resolve(true);
    if (entry.status === 'waiting') return Promise.resolve(false);
    if (entry.attempt) return entry.attempt;
    clearTimeout(entry.timer);
    const saving: Entry = { ...entry, status: 'saving', error: undefined };
    const previous = this.queues.get(entry.record) ?? Promise.resolve(true);
    const attempt = previous.then(async () => {
      try {
        await entry.commit(entry.value);
        if (this.get(key) === saving) this.publish(key, { ...entry, status: 'saved' });
        return true;
      } catch (error) {
        if (this.get(key) === saving) {
          this.publish(key, {
            ...entry,
            status: 'error',
            error: error instanceof Error ? error.message : '저장하지 못했습니다.',
          });
        }
        return false;
      }
    });
    saving.attempt = attempt;
    this.queues.set(entry.record, attempt);
    this.publish(key, saving);
    void attempt.then(() => {
      if (this.queues.get(entry.record) === attempt) this.queues.delete(entry.record);
    });
    return attempt;
  }

  async flushAll() {
    for (;;) {
      const pending = [...this.entries].filter(([, entry]) => entry.status !== 'saved');
      if (!pending.length) return true;
      const outcomes = await Promise.all(pending.map(([key]) => this.flush(key)));
      if (!outcomes.every(Boolean)) return false;
    }
  }

  async pause() {
    this.paused = true;
    for (const entry of this.entries.values()) clearTimeout(entry.timer);
    await Promise.all(this.queues.values());
  }

  resume() {
    this.paused = false;
  }

  discard(key: string) {
    const entry = this.get(key);
    if (entry?.status === 'saving') return;
    clearTimeout(entry?.timer);
    this.publish(key);
  }

  discardAll() {
    for (const key of this.entries.keys()) this.discard(key);
  }
}
