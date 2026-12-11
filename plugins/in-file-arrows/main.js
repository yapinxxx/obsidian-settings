'use strict';

// Local plugin: the header ← → arrows, Ctrl+Alt+←/→ and the View menu's back/forward
// use In-File Navigation History; with no In-File history, or In-File not loaded, they
// fall back to Obsidian's own history.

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

    // 1. The history object's go(±1): the arrows and the app:go-back/forward commands both call it.
    const histProto = Object.getPrototypeOf(leaf.history);
    const origGo = histProto.go;
    histProto.go = async function (delta) {
      const owner = this.owner;
      // Local change: image, PDF and other file views also use In-File, so Back after
      // jumping to an image returns to the clicked link's line.
      const fileView = owner && owner.view && (owner.view instanceof MarkdownView || owner.view.file);
      if ((delta === 1 || delta === -1) && fileView) {
        const s = plugin.stacks(owner);
        if (s) {
          // This pane has In-File history: use only In-File and stop at the end; mixing in
          // Obsidian's history makes Back loop.
          const list = delta < 0 ? s.back : s.fwd;
          if (list.length > 0) {
            plugin.app.workspace.setActiveLeaf(owner, { focus: true });
            await plugin.inFile().navigate(delta < 0 ? 'back' : 'fwd', owner);
          }
          plugin.refreshAll();
          return;
        }
        // No In-File history: use Obsidian's own history, but don't let In-File record
        // this step as a new jump.
        return plugin.quietGo(this, origGo, delta, owner);
      }
      return origGo.call(this, delta);
    };
    this.restores.push(() => { histProto.go = origGo; });

    // 2. Arrow enabled state: also light up when In-File has history.
    let proto = this.findNavProto();
    if (proto) {
      const origUpdate = proto.updateNavButtons;
      proto.updateNavButtons = function () {
        origUpdate.call(this);
        // With In-File history, the arrows follow only In-File's history.
        const s = plugin.stacks(this.leaf);
        if (s && this.backButtonEl) this.backButtonEl.ariaDisabled = String(s.back.length === 0);
        if (s && this.forwardButtonEl) this.forwardButtonEl.ariaDisabled = String(s.fwd.length === 0);
      };
      this.restores.push(() => { proto.updateNavButtons = origUpdate; });
    }

    // In-File has no events, so refresh the arrows shortly after each action.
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

  // Refresh now, and again at 700 ms: In-File records a same-file jump up to 600 ms late.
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
