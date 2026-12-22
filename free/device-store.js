/* Free edition only. Never opens the account cache or the server database. */
(() => {
  const DATABASE = 'beyond-free-planner.v1';
  const JOURNAL = 'beyondFree.pending.v1';
  const PREFERENCES = 'beyondFree.preferences.v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const valid = value => record(value) && ['days','weeks','months','foundation','year'].every(key => record(value[key]))
    && Object.entries(value.days).every(([key, day]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && record(day) && record(day.tasks)
      && ['A','B','C'].every(priority => Array.isArray(day.tasks[priority]) && day.tasks[priority].every(record)));
  class DeviceStore {
    constructor() {
      this.db = null; this.current = null; this.previous = null;
      this.values = {}; this.sequence = 0; this.pending = null;
      this.tail = Promise.resolve(); this.error = null; this.ready = false;
      this.writer = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this.preferences = {
        getItem: key => Object.hasOwn(this.values, key) ? this.values[key] : null,
        setItem: (key, value) => { this.values[String(key)] = String(value); this.savePreferences(); },
        removeItem: key => { delete this.values[key]; this.savePreferences(); },
        key: index => Object.keys(this.values)[index] || null,
      };
    }
    async open() {
      if (!navigator.locks || !window.indexedDB) throw new Error('최신 Safari 또는 Chrome에서 기기 저장판을 열어주세요.');
      await new Promise((resolve, reject) => {
        this.lockLifetime = navigator.locks.request('beyond-free-writer.v1', {ifAvailable: true}, async lock => {
          if (!lock) { reject(new Error('이 브라우저의 다른 창에서 무료판을 사용 중입니다. 그 창을 닫고 다시 시도하세요.')); return; }
          resolve();
          await new Promise(release => { this.release = release; });
        });
        this.lockLifetime.catch(reject);
      });
      this.db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(DATABASE, 1);
        request.onupgradeneeded = () => request.result.createObjectStore('documents');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error('기기 저장소를 열 수 없습니다. 저장 공간과 브라우저 설정을 확인하세요.'));
        request.onblocked = () => reject(new Error('기기 저장소를 사용하는 다른 창을 닫고 다시 시도하세요.'));
      });
      this.db.onversionchange = () => { this.db.close(); this.ready = false; this.fail(new Error('저장소가 업데이트되었습니다. 백업 후 앱을 다시 열어주세요.')); };
      const records = await this.read(['current', 'previous', 'preferences']);
      this.current = records.current || null; this.previous = records.previous || null;
      try { this.journalText = window.localStorage.getItem(JOURNAL); } catch {}
      if (this.current && (!valid(this.current.state) || !Number.isSafeInteger(this.current.revision) || this.current.revision < 1)) {
        throw new Error('저장된 기록을 읽지 못했습니다. 자동 초기화하지 않았습니다. 백업하거나 이전 저장본을 복구하세요.');
      }
      this.values = records.preferences && typeof records.preferences === 'object' ? records.preferences : {};
      try {
        const pendingPreferences = JSON.parse(window.localStorage.getItem(PREFERENCES) || 'null');
        if (pendingPreferences && typeof pendingPreferences === 'object' && !Array.isArray(pendingPreferences)) this.values = pendingPreferences;
      } catch { /* Planner records are independent of optional UI preferences. */ }
      let journalText = null;
      try { journalText = window.localStorage.getItem(JOURNAL); } catch { /* IndexedDB remains the source of truth. */ }
      if (journalText) {
        let journal;
        try { journal = JSON.parse(journalText); } catch { throw new Error('미저장 복구 기록을 읽지 못했습니다. 원본을 보존했습니다. 파일 백업을 먼저 보관하세요.'); }
        if (!valid(journal?.state)) throw new Error('미저장 복구 기록의 형식이 올바르지 않습니다. 원본을 보존했습니다.');
        if (journal.writer === this.current?.writer && journal.sequence === this.current?.sequence) window.localStorage.removeItem(JOURNAL);
        else {
          this.pending = {...journal, writer: this.writer, sequence: ++this.sequence};
          await this.commit(this.pending);
        }
      }
      this.ready = true;
      return this;
    }
    read(keys) {
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction('documents', 'readonly');
        const values = {};
        for (const key of keys) {
          const request = transaction.objectStore('documents').get(key);
          request.onsuccess = () => { values[key] = request.result; };
        }
        transaction.oncomplete = () => resolve(values);
        transaction.onabort = transaction.onerror = () => reject(new Error('기기 저장 기록을 읽지 못했습니다.'));
      });
    }
    transaction() {
      try { return this.db.transaction('documents', 'readwrite', {durability: 'strict'}); }
      catch { return this.db.transaction('documents', 'readwrite'); }
    }
    savePreferences() {
      try { window.localStorage.setItem(PREFERENCES, JSON.stringify(this.values)); } catch { /* IDB is authoritative after commit. */ }
      if (!this.db || this.preferenceQueued) return;
      this.preferenceQueued = true;
      queueMicrotask(() => {
        this.preferenceQueued = false;
        try {
          const transaction = this.transaction();
          transaction.objectStore('documents').put(clone(this.values), 'preferences');
          transaction.onabort = transaction.onerror = () => this.fail(new Error('기기 설정을 저장하지 못했습니다. 저장 공간을 확인하세요.'));
        } catch (error) { this.fail(error); }
      });
    }
    save(state) {
      if (!valid(state)) {
        const error = new Error('기록 형식을 확인하지 못했습니다. 원본 백업을 보관하세요.');
        this.fail(error); return Promise.reject(error);
      }
      const entry = {state: clone(state), writer: this.writer, sequence: ++this.sequence, at: new Date().toISOString()};
      this.pending = entry;
      try { window.localStorage.setItem(JOURNAL, JSON.stringify(entry)); }
      catch { /* Never claim saved until the IndexedDB transaction completes. */ }
      if (!this.ready) {
        const error = new Error('기기 저장소가 준비되지 않았습니다. 백업 후 다시 열어주세요.');
        this.fail(error); return Promise.reject(error);
      }
      const result = this.tail.catch(() => {}).then(() => this.commit(entry));
      this.tail = result;
      result.catch(error => this.fail(error));
      return result;
    }
    commit(entry) {
      return new Promise((resolve, reject) => {
        if (this.pending && entry.sequence < this.pending.sequence) { resolve({superseded: true}); return; }
        let record;
        try {
          const transaction = this.transaction();
          const store = transaction.objectStore('documents');
          const read = store.get('current');
          let conflict = false;
          read.onsuccess = () => {
            const actual = read.result;
            if ((actual?.revision || 0) !== (this.current?.revision || 0)) { conflict = true; transaction.abort(); return; }
            record = {state: entry.state, revision: (actual?.revision || 0) + 1, writer: entry.writer, sequence: entry.sequence, at: entry.at};
            if (actual && valid(actual.state)) store.put(actual, 'previous');
            store.put(record, 'current');
            store.put(clone(this.values), 'preferences');
          };
          transaction.oncomplete = () => {
            this.previous = this.current; this.current = record; this.error = null;
            if (this.pending?.sequence === entry.sequence) {
              this.pending = null;
              try { window.localStorage.removeItem(JOURNAL); } catch {}
            }
            resolve(record);
          };
          transaction.onabort = transaction.onerror = () => reject(new Error(conflict
            ? '다른 창에서 기록이 변경되었습니다. 현재 내용을 백업한 뒤 다시 열어주세요.'
            : '기기 저장에 실패했습니다. 기록을 닫지 말고 파일 백업을 보관하세요.'));
        } catch (error) { reject(error); }
      });
    }
    fail(error) { this.error = error; window.dispatchEvent(new CustomEvent('free-storage-error', {detail: error})); }
    async flush() { await this.tail; if (this.pending) throw this.error || new Error('기기 저장을 완료하지 못했습니다.'); }
    backup() {
      const result = {format: 'beyond-work-planner-backup', version: 2, edition: 'free', exportedAt: new Date().toISOString(), account: '', state: clone(this.pending?.state || this.current?.state || {})};
      if (!this.ready) result.recovery = {current: this.current, previous: this.previous, pendingJournal: this.journalText || null};
      return result;
    }
    async restorePrevious() {
      if (!valid(this.previous?.state)) throw new Error('복구할 이전 저장본이 없습니다.');
      const previous = clone(this.previous);
      const transaction = this.transaction();
      const store = transaction.objectStore('documents');
      if (this.current) store.put(this.current, 'quarantine');
      const revision = Number.isSafeInteger(this.current?.revision) && this.current.revision > 0 ? this.current.revision : previous.revision;
      store.put({...previous, revision: revision + 1}, 'current');
      await new Promise((resolve, reject) => { transaction.oncomplete = resolve; transaction.onabort = transaction.onerror = () => reject(new Error('이전 저장본 복구에 실패했습니다. 원본은 보존되었습니다.')); });
      window.localStorage.removeItem(JOURNAL);
    }
  }
  window.FreeDeviceStore = new DeviceStore();
})();
