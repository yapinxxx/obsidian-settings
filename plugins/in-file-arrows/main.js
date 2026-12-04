'use strict';

// 本機 plugin：讓標題列的 ← → 箭頭、Ctrl+Alt+←/→、View 選單的上一頁/下一頁
// 都走 In-File Navigation History；In-File 沒有紀錄或未載入時，退回 Obsidian 原本的歷史。

const { Plugin, MarkdownView } = require('obsidian');

const IN_FILE_ID = 'in-file-nav-history';

module.exports = class InFileArrows extends Plugin {
  onload() {
    this.restores = [];
    this.app.workspace.onLayoutReady(() => this.install());
  }

  onunload() {
    for (const undo of this.restores) undo();
    this.restores = [];
    this.refreshAll();
  }

  inFile() {
    return this.app.plugins.plugins[IN_FILE_ID] || null;
  }

  stacks(leaf) {
    const p = this.inFile();
    return p && p.history ? p.history[leaf.id] : null;
  }

  install() {
    const plugin = this;
    let leaf = null;
    this.app.workspace.iterateAllLeaves((l) => { if (!leaf && l.history) leaf = l; });
    if (!leaf) return;

    // 1. 歷史物件的 go(±1)：箭頭與 app:go-back/forward 指令都呼叫它。
    const histProto = Object.getPrototypeOf(leaf.history);
    const origGo = histProto.go;
    histProto.go = async function (delta) {
      const owner = this.owner;
      if ((delta === 1 || delta === -1) && owner && owner.view instanceof MarkdownView) {
        const s = plugin.stacks(owner);
        if (s) {
          // 這個分頁已有 In-File 紀錄：只走 In-File，到頭就停，不混用 Obsidian 的歷史（混用會來回循環）。
          const list = delta < 0 ? s.back : s.fwd;
          if (list.length > 0) {
            plugin.app.workspace.setActiveLeaf(owner, { focus: true });
            await plugin.inFile().navigate(delta < 0 ? 'back' : 'fwd');
          }
          plugin.refreshAll();
          return;
        }
        // 沒有 In-File 紀錄：走 Obsidian 原本的歷史，但不讓 In-File 把這一步記成新的跳躍。
        return plugin.quietGo(this, origGo, delta, owner);
      }
      return origGo.call(this, delta);
    };
    this.restores.push(() => { histProto.go = origGo; });

    // 2. 箭頭的可用狀態：In-File 有紀錄時也要亮起來。
    let proto = this.findNavProto();
    if (proto) {
      const origUpdate = proto.updateNavButtons;
      proto.updateNavButtons = function () {
        origUpdate.call(this);
        // 有 In-File 紀錄時，箭頭只看 In-File 的紀錄。
        const s = plugin.stacks(this.leaf);
        if (s && this.backButtonEl) this.backButtonEl.ariaDisabled = String(s.back.length === 0);
        if (s && this.forwardButtonEl) this.forwardButtonEl.ariaDisabled = String(s.fwd.length === 0);
      };
      this.restores.push(() => { proto.updateNavButtons = origUpdate; });
    }

    // In-File 沒有事件，故在操作後稍等再更新箭頭。
    const soon = () => this.refreshSoon();
    this.registerDomEvent(document, 'mouseup', soon, true);
    this.registerDomEvent(document, 'keyup', soon, true);
    this.registerEvent(this.app.workspace.on('active-leaf-change', soon));
    this.registerEvent(this.app.workspace.on('file-open', soon));
    this.refreshAll();
  }

  async quietGo(history, origGo, delta, leaf) {
    const p = this.inFile();
    if (!p) return origGo.call(history, delta);
    p.navigating = true;
    try {
      return await origGo.call(history, delta);
    } finally {
      const e = p.entryForLeaf(leaf);
      if (e) p.snapshots[leaf.id] = e;
      window.setTimeout(() => { p.navigating = false; }, 100);
      this.refreshSoon();
    }
  }

  findNavProto() {
    let found = null;
    this.app.workspace.iterateAllLeaves((l) => {
      if (found || !l.view) return;
      let p = Object.getPrototypeOf(l.view);
      while (p && !Object.prototype.hasOwnProperty.call(p, 'updateNavButtons')) p = Object.getPrototypeOf(p);
      if (p) found = p;
    });
    return found;
  }

  // 立即更新一次；In-File 最晚 600 ms 才記下同檔跳躍，故 700 ms 再更新一次。
  refreshSoon() {
    this.refreshAll();
    if (this._timer) window.clearTimeout(this._timer);
    this._timer = window.setTimeout(() => { this._timer = null; this.refreshAll(); }, 700);
  }

  refreshAll() {
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.view && typeof l.view.updateNavButtons === 'function') l.view.updateNavButtons();
    });
  }
};
