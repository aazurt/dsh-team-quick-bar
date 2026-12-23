window.__ModuleLoader__.load({
  id: 'dsh-team-quick-bar',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** Locale namespace owned by this quick bar. */
    const NS = 'team.quick-bar';
    const zh = {
      'leader.label': '领队模型',
      'teammate.label': '队友模型',
      'teammate.inherit': '跟随父级',
      'count.label': '子代理数量',
      'loading': '加载中…',
      'count.hint': '同时运行的子代理上限',
    };
    const en = {
      'leader.label': 'Leader model',
      'teammate.label': 'Teammate model',
      'teammate.inherit': 'Follow parent',
      'count.label': 'Subagents',
      'loading': 'Loading…',
      'count.hint': 'Maximum subagents running at once',
    };

    /** Option-value encoding: provider and model joined by a NUL separator. */
    const SEP = '\u0000';
    const encode = (provider, model) => provider + SEP + model;
    function decode(value) {
      const index = value.indexOf(SEP);
      if (index < 0) return null;
      return { provider: value.slice(0, index), model: value.slice(index + 1) };
    }

    /** uSES wrapper for any subscribe/getSnapshot source (directory store, form scope). */
    function useSnapshot(source) {
      const subscribe = React.useCallback((listener) => source.subscribe(listener), [source]);
      const getSnapshot = React.useCallback(() => source.getSnapshot(), [source]);
      return React.useSyncExternalStore(subscribe, getSnapshot);
    }

    /** Stable idle store used while the session directory is unresolved. */
    const IDLE_DIRECTORY = {
      subscribe: () => () => {},
      getSnapshot: () => ({ current: null, routable: null, groups: [], failures: [], status: 'idle', pending: null, error: null }),
    };

    const COUNT_MIN = 1;
    const COUNT_MAX = 64;

    const CSS = `
.tqb-root { display: flex; align-items: center; }
.tqb-group {
  display: inline-flex; align-items: center; gap: 14px;
  padding: 3px 10px; border-radius: var(--dsw-radius-md, 10px);
  border: 1px solid var(--dsw-alias-card-border, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-card-bg, transparent);
}
/* Compact seat for the New Session (hero) options row: the row is narrow,
   so shrink the gaps and the select widths while keeping every control. */
.tqb-root-compact .tqb-group { gap: 8px; padding: 2px 8px; }
.tqb-root-compact .tqb-field { gap: 4px; }
.tqb-root-compact .tqb-select { max-width: 132px; padding: 2px 4px; }
.tqb-field { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.tqb-label {
  font-size: var(--dsh-content-font-size-secondary, 12px);
  color: var(--dsw-alias-label-secondary, #6b6b6b);
  white-space: nowrap; user-select: none;
}
.tqb-select {
  max-width: 210px; padding: 2px 6px; border: 1px solid transparent;
  border-radius: var(--dsw-radius-sm, 6px); background: transparent;
  color: var(--dsw-alias-label-primary, #1f1f1f);
  font-size: var(--dsh-content-font-size-secondary, 12px); font-family: inherit;
  text-overflow: ellipsis;
}
.tqb-select:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12)); }
.tqb-select:focus-visible { outline: 1px solid var(--dsw-alias-focus-ring, #247bbf); outline-offset: 1px; }
.tqb-select:disabled { opacity: 0.55; }
/* Popup list: options inherit the theme text color but default to a white
   popup background, which washes them out. Pin both to theme tokens so the
   dropdown matches the select itself in every skin. */
.tqb-select option {
  background: var(--dsw-alias-card-bg, #2b2b2b);
  color: var(--dsw-alias-label-primary, #f0f0f0);
}
.tqb-select optgroup {
  background: var(--dsw-alias-card-bg, #2b2b2b);
  color: var(--dsw-alias-label-secondary, #b9b9b9);
  font-weight: 600;
}
.tqb-stepper { display: inline-flex; align-items: center; gap: 2px; }
.tqb-step {
  width: 22px; height: 22px; padding: 0; border: none;
  border-radius: var(--dsw-radius-sm, 6px); background: transparent;
  color: var(--dsw-alias-label-secondary, #6b6b6b);
  font-size: 14px; line-height: 1; cursor: pointer;
}
.tqb-step:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.14)); color: var(--dsw-alias-label-primary, #1f1f1f); }
.tqb-step:disabled { opacity: 0.4; cursor: default; }
.tqb-count {
  min-width: 22px; text-align: center;
  font-size: var(--dsh-content-font-size-secondary, 12px);
  color: var(--dsw-alias-label-primary, #1f1f1f);
  font-variant-numeric: tabular-nums; user-select: none;
}
`;

    /** Label + native select used by both model fields. */
    function Field({ labelKey, t, control }) {
      return h('div', { className: 'tqb-field' },
        h('span', { className: 'tqb-label' }, t(labelKey)),
        control);
    }

    function TeamQuickBar(props) {
      const { t, sessionId, useSession, useProjection, directoryFor, teamScope, modelScope, seat } = props;
      const compact = seat === 'hero';

      // Resolve the shared ModelDirectory before the hooks; a failed lookup simply
      // disables the leader field (the directory can also appear later on re-render).
      let directory = null;
      try { directory = directoryFor(sessionId); } catch (error) { directory = null; }

      const isChild = useSession((snapshot) => snapshot.subagent !== null);
      const team = useProjection('agentTeam');
      const directoryState = useSnapshot(directory === null ? IDLE_DIRECTORY : directory.store);
      const teamForm = useSnapshot(teamScope);
      const modelForm = useSnapshot(modelScope);

      React.useEffect(() => {
        if (directory !== null) void directory.load().catch(() => { /* shared error stays in the store */ });
      }, [directory]);

      if (isChild) return null;
      if (team === undefined || team.enabled !== true) return null;

      // ---- Leader model (this session, shared with the composer model seat) ----
      const current = directoryState.current;
      const groups = directoryState.groups;
      const leaderValue = current === null ? '' : encode(current.provider, current.model);
      const catalogKeys = new Set();
      for (const group of groups) {
        for (const model of group.models) catalogKeys.add(encode(group.id, model.id));
      }
      const leaderSelectable = current !== null
        && directoryState.status !== 'selecting'
        && (directoryState.routable !== false || catalogKeys.has(leaderValue));
      const onLeaderChange = (event) => {
        const selection = decode(event.target.value);
        if (selection === null || directory === null) return;
        void directory.select(selection).catch(() => { /* failure surfaces in the store */ });
      };
      const leaderOptions = [];
      if (!leaderSelectable && leaderValue === '') {
        leaderOptions.push(h('option', { key: '__idle__', value: '' }, t('loading')));
      } else if (current !== null && !catalogKeys.has(leaderValue)) {
        leaderOptions.push(h('option', { key: '__current__', value: leaderValue },
          (current.model !== undefined ? current.model : current.provider) + ' · ' + current.provider));
      }
      for (const group of groups) {
        leaderOptions.push(h('optgroup', { key: group.id, label: group.name },
          group.models.map((model) => h('option', { key: model.id, value: encode(group.id, model.id) },
            model.name !== undefined ? model.name : model.id))));
      }

      // ---- Teammate default model (subagent-model-selection-settings) ----
      const modelReady = modelForm.status === 'ready' && modelForm.value !== undefined;
      const modelValue = modelReady ? modelForm.value : null;
      const teammateSelection = modelValue === null || modelValue.defaultModel === undefined
        ? ''
        : encode(modelValue.defaultModel.provider, modelValue.defaultModel.model);
      const teammateOptions = [];
      if (!modelReady) {
        teammateOptions.push(h('option', { key: '__idle__', value: '' }, t('loading')));
      } else {
        // Offer the full provider catalog (the same directory groups the leader
        // field uses), the way the settings card joins the live catalog with
        // saved routes: the stored allowlist starts EMPTY, so options built
        // from allowedModels alone left only "跟随父级" selectable until the
        // first save. Picking a catalog model still merges it into
        // allowedModels and enables the setting (see onTeammateChange).
        const offeredKeys = new Set();
        for (const group of groups) {
          teammateOptions.push(h('optgroup', { key: group.id, label: group.name },
            group.models.map((model) => {
              const key = encode(group.id, model.id);
              offeredKeys.add(key);
              return h('option', { key, value: key },
                model.name !== undefined ? model.name : model.id);
            })));
        }
        // Saved routes the current catalog no longer advertises stay visible.
        const saved = Array.isArray(modelValue.allowedModels) ? modelValue.allowedModels : [];
        for (const entry of saved) {
          const key = encode(entry.provider, entry.model);
          if (!offeredKeys.has(key)) {
            teammateOptions.push(h('option', { key: '__saved__', value: key },
              entry.model + ' · ' + entry.provider));
          }
        }
        if (modelValue.defaultModel !== undefined) {
          const key = encode(modelValue.defaultModel.provider, modelValue.defaultModel.model);
          if (!offeredKeys.has(key)) {
            teammateOptions.push(h('option', { key: '__default__', value: key },
              modelValue.defaultModel.model + ' · ' + modelValue.defaultModel.provider));
          }
        }
        teammateOptions.unshift(h('option', { key: '__inherit__', value: '' }, t('teammate.inherit')));
      }
      const onTeammateChange = (event) => {
        if (!modelReady) return;
        const value = event.target.value;
        let ops;
        if (value === '') {
          ops = [{ op: 'unset', path: ['defaultModel'] }];
        } else {
          const chosen = decode(value);
          if (chosen === null) return;
          const allowed = Array.isArray(modelValue.allowedModels) ? modelValue.allowedModels : [];
          const merged = allowed.some((entry) => entry.provider === chosen.provider && entry.model === chosen.model)
            ? allowed
            : [...allowed, chosen];
          ops = [
            { op: 'set', path: ['enabled'], value: true },
            { op: 'set', path: ['allowedModels'], value: merged },
            { op: 'set', path: ['defaultModel'], value: chosen },
          ];
        }
        void modelScope.mutate(ops, modelForm.revision).catch(() => { /* refused write snaps back via the snapshot */ });
      };

      // ---- Subagent count stepper (subagent settings) ----
      const teamReady = teamForm.status === 'ready' && teamForm.value !== undefined;
      const count = teamReady && typeof teamForm.value.maxActiveSubagents === 'number'
        ? teamForm.value.maxActiveSubagents
        : null;
      const countWritable = teamReady && teamForm.writable === true && count !== null;
      const onStep = (delta) => {
        if (!countWritable) return;
        const next = Math.min(COUNT_MAX, Math.max(COUNT_MIN, count + delta));
        if (next === count) return;
        void teamScope.mutate([{ op: 'set', path: ['maxActiveSubagents'], value: next }], teamForm.revision)
          .catch(() => { /* refused write snaps back via the snapshot */ });
      };

      return h('div', { className: compact ? 'tqb-root tqb-root-compact' : 'tqb-root' },
        h('style', null, CSS),
        h('div', { className: 'tqb-group' },
          Field({ labelKey: 'leader.label', t, control: h('select', {
            className: 'tqb-select',
            value: leaderSelectable || leaderValue !== '' ? leaderValue : '',
            disabled: !leaderSelectable,
            onChange: onLeaderChange,
            'aria-label': t('leader.label'),
          }, leaderOptions) }),
          modelReady && Field({ labelKey: 'teammate.label', t, control: h('select', {
            className: 'tqb-select',
            value: teammateSelection,
            disabled: modelForm.writable !== true,
            onChange: onTeammateChange,
            'aria-label': t('teammate.label'),
          }, teammateOptions) }),
          teamReady && Field({ labelKey: 'count.label', t, control: h('span', {
            className: 'tqb-stepper',
            title: t('count.hint'),
          },
            h('button', {
              type: 'button', className: 'tqb-step',
              disabled: !countWritable || count <= COUNT_MIN,
              onClick: () => onStep(-1),
              'aria-label': t('count.label') + ' −',
            }, '−'),
            h('span', { className: 'tqb-count' }, String(count)),
            h('button', {
              type: 'button', className: 'tqb-step',
              disabled: !countWritable || count >= COUNT_MAX,
              onClick: () => onStep(1),
              'aria-label': t('count.label') + ' +',
            }, '+')) }),
        ));
    }

    return {
      inject: ['slots', 'locale', 'configForms', 'modelDirectories'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'team-quick-bar: dictionaries');
        const teamScope = ctx.configForms.get('subagent');
        const modelScope = ctx.configForms.get('subagent-model-selection-settings');
        const directoryFor = (id) => {
          try { return ctx.modelDirectories.directoryFor(id); } catch (error) { return null; }
        };
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'team-quick-bar',
          order: 10,
          locale: NS,
          inject: (sessionId) => ({
            directoryFor,
            teamScope,
            modelScope,
            seat: 'dock',
          }),
        }, TeamQuickBar));
        // Home (hero) screen: the composer.dock slot only mounts in the session
        // view, so seat a second copy of the bar in the New Session options row
        // — the same controls stay selectable when team mode is enabled before
        // the first message.
        ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
          name: 'conversation.hero.options',
          id: 'team-quick-bar',
          order: 10,
          locale: NS,
          inject: (sessionId) => ({
            directoryFor,
            teamScope,
            modelScope,
            seat: 'hero',
          }),
        }, TeamQuickBar));
      },
    };
  },
});
