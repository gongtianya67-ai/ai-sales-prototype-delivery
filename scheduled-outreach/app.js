(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value = '') => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
  const graphemeLength = (value) => {
    if (Intl.Segmenter) return [...new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }).segment(value)].length;
    return [...value].length;
  };

  const radarOptions = ['企业解决方案介绍', '客户成功案例', '预约产品演示'];
  const state = {
    rules: [{ id: crypto.randomUUID(), day: '1', time: '', items: [] }],
    activeRuleId: null,
    addMenuRuleId: null,
    imageTargetId: null,
    draggedItemId: null,
    dirty: false,
  };

  function iconFor(type) {
    return type === 'text' ? './assets/chat.svg' : type === 'image' ? './assets/picture.svg' : './assets/attachment.svg';
  }

  function labelFor(type) {
    return type === 'text' ? '文本' : type === 'image' ? '图片' : type === 'video' ? '视频' : '雷达链接';
  }

  function render() {
    $('#rule-count-tab').textContent = state.rules.length;
    $('#rules-root').innerHTML = state.rules.map((rule, index) => ruleMarkup(rule, index)).join('');
  }

  const weekdays = ['一','二','三','四','五','六','日'];

  function ruleMarkup(rule, ruleIndex) {
    const count = rule.items.length;
    return `
      <section class="rule-card" data-rule-id="${rule.id}">
        <div class="rule-title-row">
          <div class="rule-title">
            <h2>规则${ruleIndex + 1}</h2>
            <span class="trigger-tag">${triggerName(state.trigger)}</span>
          </div>
          <button class="icon-button rule-delete" type="button" data-action="delete-rule" aria-label="删除规则 ${ruleIndex + 1}" ${state.rules.length === 1 ? 'disabled' : ''}>
            <img src="./assets/trash-01.svg" alt="">
          </button>
        </div>
        <div class="rule-fields">
          <div class="field">
            <label for="day-${rule.id}">${state.trigger === "delay" ? "延迟时长" : state.trigger === "weekly" ? "第几周" : "第几天"}<span class="required">*</span></label>
            <div class="number-wrap">
              <input class="text-input" id="day-${rule.id}" data-field="day" inputmode="numeric" value="${esc(rule.day)}" aria-label="${state.trigger === "delay" ? "延迟时长" : state.trigger === "weekly" ? "第几周" : "第几天"}">
              ${state.trigger === 'delay' ? `<select class="text-input delay-unit" data-field="delayUnit" aria-label="延迟单位" ${ruleIndex ? 'disabled' : ''}>
                <option value="minute" ${state.delayUnit === 'minute' ? 'selected' : ''}>分钟</option>
                <option value="second" ${state.delayUnit === 'second' ? 'selected' : ''}>秒</option>
              </select>` : state.trigger === 'weekly' ? '<span>周</span>' : '<span>天</span>'}
            </div>
          </div>
          ${state.trigger === 'weekly' ? `<div class="field"><label for="weekday-${rule.id}">星期</label><select class="text-input" id="weekday-${rule.id}" data-field="weekday">${weekdays.map((day, index) =>
            `<option value="${index + 1}" ${Number(rule.weekday || 1) === index + 1 ? 'selected' : ''}>星期${day}</option>`).join('')}</select></div>` : ''}
          <div class="field" ${state.trigger === "delay" ? "hidden" : ""}>
            <label for="time-${rule.id}">发送时间<span class="required">*</span></label>
            ${state.trigger === 'delay' ? '' : '<div data-rule-time-picker></div>'}
          </div>
          <section class="content-section" aria-labelledby="content-${rule.id}">
            <div class="content-label-row">
              <div class="content-title-wrap">
                <span class="content-title" id="content-${rule.id}">发送内容<span class="required">*</span></span>
                <span class="sequence-hint">将按以下顺序依次发送</span>
              </div>
              <span class="content-count">共 ${count}/10 条</span>
            </div>
            ${count ? `<div class="content-list">${rule.items.map((item, itemIndex) => itemMarkup(item, itemIndex, count)).join('')}</div>` : `
              <div class="send-empty">暂无发送内容，请点击下方“添加发送内容”</div>
            `}
            <div class="content-actions">
              <button class="button button-secondary" type="button" data-action="toggle-add-menu" aria-expanded="${state.addMenuRuleId === rule.id}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                添加发送内容
              </button>
              <button class="button button-text preview-button" type="button" data-action="preview">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 8-16 8 3-8-3-8Zm3 8h7"/></svg>
                预览发送顺序
              </button>
              ${state.addMenuRuleId === rule.id ? addMenuMarkup() : ''}
            </div>
          </section>
        </div>
      </section>`;
  }

  function itemMarkup(item, index, count) {
    const collapsed = item.collapsed ? 'is-collapsed' : '';
    return `
      <article class="content-item ${collapsed}" draggable="true" data-item-id="${item.id}">
        <header class="item-head">
          <button class="drag-handle" type="button" data-action="drag-handle" aria-label="拖动第 ${index + 1} 条内容，按 Alt 加上下方向键可调整顺序" title="拖动排序">⠿</button>
          <span class="item-index">${index + 1}</span>
          <span class="type-tag tag-${item.type}">
            <img src="${iconFor(item.type)}" alt="">${labelFor(item.type)}
          </span>
          <span class="item-spacer"></span>
          <button class="icon-button collapse-button ${item.collapsed ? 'is-collapsed' : ''}" type="button" data-action="collapse-item" aria-label="${item.collapsed ? '展开' : '收起'}第 ${index + 1} 条">
            <img src="./assets/chevron-down.svg" alt="">
          </button>
          <details class="sop-item-more">
            <summary class="icon-button" aria-label="更多操作">⋮</summary>
            <div class="sop-item-menu">
              <button type="button" data-action="move-item-up" ${index === 0 ? 'disabled' : ''}>上移</button>
              <button type="button" data-action="move-item-down" ${index === count - 1 ? 'disabled' : ''}>下移</button>
            </div>
          </details>
          <button class="icon-button item-delete" type="button" data-action="delete-item" aria-label="删除第 ${index + 1} 条内容">
            <img src="./assets/trash-01.svg" alt="">
          </button>
        </header>
        <div class="item-body">${itemBodyMarkup(item)}</div>
      </article>`;
  }

  function itemBodyMarkup(item) {
    if (item.type === 'text') {
      const length = graphemeLength(item.value);
      const error = item.touched && !item.value.trim();
      return `
        <div class="textarea-wrap">
          <textarea class="textarea ${error ? 'is-error' : ''}" data-field="text" maxlength="1000" placeholder="请输入要单独发送的文本内容" aria-label="单独发送的文本内容" aria-describedby="error-${item.id}">${esc(item.value)}</textarea>
          <span class="char-count">${length} / 1000</span>
        </div>
        <div class="field-error" id="error-${item.id}">${error ? '请输入文本内容' : ''}</div>`;
    }
    if (['image', 'video'].includes(item.type)) {
      return `
        <div class="image-row">
          ${item.type === "video" ? `<video class="image-thumb" controls src="${esc(item.url)}"></video>` : `<img class="image-thumb" src="${esc(item.url)}" alt="${esc(item.name)} 预览">`}
          <div class="image-meta">
            <div class="image-name" title="${esc(item.name)}">${esc(item.name)}</div>
            
          </div>
          <button class="button button-secondary" type="button" data-action="replace-image">重新上传</button>
        </div>`;
    }
    return `
      <div class="select-wrap">
        <button class="select-trigger" type="button" data-action="toggle-radar" aria-expanded="${item.open}">
          <span class="${item.value ? '' : 'placeholder'}">${esc(item.value || '请选择雷达链接')}</span>
          <img src="./assets/chevron-down.svg" alt="">
        </button>
        ${item.open ? `
          <div class="select-menu" role="listbox" aria-label="选择雷达链接">
            ${radarOptions.map((option) => `<button class="select-option ${item.value === option ? 'is-selected' : ''}" type="button" role="option" aria-selected="${item.value === option}" data-action="select-radar" data-value="${esc(option)}">${esc(option)}</button>`).join('')}
          </div>` : ''}
      </div>
      <div class="radar-help">客户点击后将记录访问行为。</div>`;
  }

  function addMenuMarkup() {
    return `
      <div class="add-menu" role="menu" aria-label="添加发送内容">
        <button class="add-option" type="button" role="menuitem" data-add-type="text"><img src="./assets/chat.svg" alt="">文本</button>
        <button class="add-option" type="button" role="menuitem" data-add-type="image"><img src="./assets/picture.svg" alt="">图片</button>
        <button class="add-option" type="button" role="menuitem" data-add-type="video"><img src="./assets/attachment.svg" alt="">视频</button>
        <button class="add-option" type="button" role="menuitem" data-add-type="radar" ${$('#sop-type').value === 'group' ? 'disabled' : ''}><img src="./assets/attachment.svg" alt="">雷达链接</button>
      </div>`;
  }

  function getRule(ruleId) {
    return state.rules.find((rule) => rule.id === ruleId);
  }

  function locateItem(itemId) {
    for (const rule of state.rules) {
      const index = rule.items.findIndex((item) => item.id === itemId);
      if (index >= 0) return { rule, item: rule.items[index], index };
    }
    return null;
  }

  function markDirty() {
    state.dirty = true;
  }

  function addItem(ruleId, type, data = {}) {
    const rule = getRule(ruleId);
    if (!rule) return;
    if (rule.items.length >= 10) {
      showMessage("每条规则最多添加 10 条发送内容", "error");
      return;
    }
    if (state.trigger === 'daily' && type === 'text' && rule.items.some((item) => item.type === 'text')) {
      showMessage('每日触达每条规则仅允许 1 条文本', 'error');
      return;
    }
    if ($('#sop-type').value === 'group' && type === 'radar') {
      showMessage('群 SOP 不能选择雷达链接', 'error');
      return;
    }
    rule.items.push({
      id: crypto.randomUUID(),
      type,
      value: '',
      touched: false,
      collapsed: false,
      open: false,
      ...data,
    });
    markDirty();
    state.addMenuRuleId = null;
    render();
  }

  function requestImage(ruleId, itemId = null, type = "image") {
    state.fileType = type;
    $("#image-picker").accept = type + "/*";
    state.activeRuleId = ruleId;
    state.imageTargetId = itemId;
    state.addMenuRuleId = null;
    render();
    $('#image-picker').value = '';
    $('#image-picker').click();
  }

  function moveItem(rule, from, to) {
    if (to < 0 || to >= rule.items.length || from === to) return;
    const [item] = rule.items.splice(from, 1);
    rule.items.splice(to, 0, item);
    markDirty();
    render();
  }

  function openPreview(rule) {
    $('#modal-layer').returnFocus = document.activeElement;
    const rows = rule.items.map((item, index) => {
      const detail = item.type === 'text' ? (item.value.trim() || '未填写文本') : ['image', 'video'].includes(item.type) ? item.name : (item.value || '未选择雷达链接');
      return `
        <li class="preview-row ${item.type === 'video' ? 'preview-row-video' : ''}">
          <span class="preview-order">${index + 1}</span>
          <span class="type-tag tag-${item.type}"><img src="${iconFor(item.type)}" alt="">${labelFor(item.type)}</span>
          <span class="preview-copy"><strong>${labelFor(item.type)}</strong><span title="${esc(detail)}">${esc(detail)}</span></span>
          ${item.type === 'video' ? `<div class="preview-video">${previewMessage(item)}</div>` : ''}
        </li>`;
    }).join('');
    $('#modal-layer').innerHTML = `
      <div class="modal-backdrop" data-modal>
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="preview-title">
          <header class="modal-head">
            <h2 id="preview-title">预览发送顺序</h2>
            <button class="icon-button" type="button" data-close-modal aria-label="关闭预览"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
          </header>
          <div class="modal-body">${rows ? `<ol class="preview-list">${rows}</ol>` : '<div class="modal-empty">暂未添加发送内容</div>'}</div>
          <footer class="modal-footer"><button class="button button-primary" type="button" data-close-modal>完成</button></footer>
        </section>
      </div>`;
    bindPreviewPlayback($('#modal-layer'));
    $('[data-close-modal]').focus();
  }

  function showMessage(copy, type = "success") {
    const messageHost = $('#message-host');
    const activeDialog = $('#task-overlay[open]') || $('#task-drawer[open]');
    (activeDialog || document.body).append(messageHost);
    messageHost.innerHTML = `
      <div class="message message-${type}" role="${type === "error" ? "alert" : "status"}">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.25a6.75 6.75 0 1 0 0 13.5A6.75 6.75 0 0 0 8 1.25Zm3.23 4.58-3.8 4.35a.75.75 0 0 1-1.1.03L4.72 8.6a.75.75 0 1 1 1.06-1.06l1.04 1.04 3.28-3.75a.75.75 0 1 1 1.13.99Z"/></svg>
        <span>${esc(copy)}</span>
      </div>`;
    clearTimeout(showMessage.timer);
    showMessage.timer = setTimeout(() => { $('#message-host').innerHTML = ''; }, 3000);
  }

  function validate() {
    let valid = true;
    const dailySlots = new Set();
    state.rules.forEach((rule) => {
      if (rule.day === '' || !Number.isSafeInteger(Number(rule.day)) ||
          Number(rule.day) < (state.trigger === 'delay' ? 1 : 0) || (state.trigger === 'delay' && Number(rule.day) > (state.delayUnit === 'second' ? 604800 : 10080)) ||
          (state.trigger !== 'delay' && !rule.time) || !rule.items.length) valid = false;
      if (state.trigger !== 'delay') {
        const weekday = state.trigger === 'weekly' ? Number(rule.weekday || 1) : '';
        const slot = Number(rule.day) + ':' + weekday + ':' + rule.time;
        if (dailySlots.has(slot) || (state.trigger === 'daily' && rule.items.filter((item) => item.type === 'text').length > 1)) valid = false;
        dailySlots.add(slot);
      }
      if (rule.items.length > 10 || ($('#sop-type').value === 'group' && rule.items.some((item) => item.type === 'radar'))) valid = false;
      rule.items.forEach((item) => {
        if (item.type === 'text' && !item.value.trim()) { item.touched = true; valid = false; }
        if (item.type === 'radar' && !item.value) valid = false;
      });
    });
    render();
    return valid;
  }

  document.addEventListener('click', (event) => {
    const ruleNode = event.target.closest('[data-rule-id]');
    const itemNode = event.target.closest('[data-item-id]');
    const ruleId = ruleNode?.dataset.ruleId;
    const itemId = itemNode?.dataset.itemId;
    const action = event.target.closest('[data-action]')?.dataset.action;

    if (event.target.closest('[data-add-type]')) {
      const type = event.target.closest('[data-add-type]').dataset.addType;
      if (['image', 'video'].includes(type)) requestImage(ruleId, null, type);
      else addItem(ruleId, type);
      return;
    }
    if (action === 'toggle-add-menu') {
      state.addMenuRuleId = state.addMenuRuleId === ruleId ? null : ruleId;
      render();
      return;
    }
    if (action === 'delete-rule') {
      state.rules = state.rules.filter((rule) => rule.id !== ruleId);
      markDirty();
      render();
      return;
    }
    if (action === 'preview') {
      openPreview(getRule(ruleId));
      return;
    }
    if (action === 'collapse-item') {
      const found = locateItem(itemId);
      found.item.collapsed = !found.item.collapsed;
      render();
      return;
    }
    document.querySelectorAll('.sop-item-more[open]').forEach((menu) => {
      if (!menu.contains(event.target)) menu.open = false;
    });
    if (action === 'move-item-up' || action === 'move-item-down') {
      const found = locateItem(itemId);
      moveItem(found.rule, found.index, found.index + (action === 'move-item-up' ? -1 : 1));
      $(`[data-item-id="${itemId}"] .sop-item-more summary`)?.focus();
      return;
    }
    if (action === 'delete-item') {
      const found = locateItem(itemId);
      found.rule.items.splice(found.index, 1);
      markDirty();
      render();
      return;
    }
    if (action === 'replace-image') {
      requestImage(ruleId, itemId, locateItem(itemId).item.type);
      return;
    }
    if (action === 'toggle-radar') {
      const found = locateItem(itemId);
      found.rule.items.forEach((entry) => { if (entry.id !== itemId) entry.open = false; });
      found.item.open = !found.item.open;
      render();
      return;
    }
    if (action === 'select-radar') {
      const found = locateItem(itemId);
      found.item.value = event.target.closest('[data-value]').dataset.value;
      found.item.open = false;
      markDirty();
      render();
      return;
    }
    if (event.target.closest('[data-close-modal]') || (event.target.matches('[data-modal]'))) {
      const layer = $('#modal-layer');
      layer.replaceChildren();
      layer.returnFocus?.focus();
    }
  });

  document.addEventListener('input', (event) => {
    const ruleNode = event.target.closest('[data-rule-id]');
    const itemNode = event.target.closest('[data-item-id]');
    if (event.target.dataset.field === 'delayUnit') {
      state.delayUnit = event.target.value;
      document.querySelectorAll('[data-field="delayUnit"]').forEach((select) => { select.value = state.delayUnit; });
      markDirty();
    }
    if (event.target.dataset.field === 'weekday') {
      getRule(ruleNode.dataset.ruleId).weekday = event.target.value;
      markDirty();
    }
    if (event.target.dataset.field === 'day') {
      getRule(ruleNode.dataset.ruleId).day = event.target.value.replace(/\D/g, '');
      event.target.value = getRule(ruleNode.dataset.ruleId).day;
      markDirty();
    }
    if (event.target.dataset.field === 'text') {
      const found = locateItem(itemNode.dataset.itemId);
      found.item.value = event.target.value;
      found.item.touched = true;
      const count = $('.char-count', itemNode);
      count.textContent = `${graphemeLength(event.target.value)} / 1000`;
      event.target.classList.toggle('is-error', !event.target.value.trim());
      $('.field-error', itemNode).textContent = event.target.value.trim() ? '' : '请输入文本内容';
      markDirty();
    }
  });

  document.addEventListener('keydown', (event) => {
    const handle = event.target.closest('[data-action="drag-handle"]');
    if (!handle || !event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const found = locateItem(handle.closest('[data-item-id]').dataset.itemId);
    moveItem(found.rule, found.index, found.index + (event.key === 'ArrowUp' ? -1 : 1));
  });

  document.addEventListener('dragstart', (event) => {
    const item = event.target.closest('[data-item-id]');
    if (!item) return;
    state.draggedItemId = item.dataset.itemId;
    item.classList.add('is-dragging');
    event.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragend', (event) => {
    event.target.closest('[data-item-id]')?.classList.remove('is-dragging');
    document.querySelectorAll('.is-dragover').forEach((node) => node.classList.remove('is-dragover'));
    state.draggedItemId = null;
  });
  document.addEventListener('dragover', (event) => {
    const target = event.target.closest('[data-item-id]');
    if (!target || target.dataset.itemId === state.draggedItemId) return;
    event.preventDefault();
    document.querySelectorAll('.is-dragover').forEach((node) => node.classList.remove('is-dragover'));
    target.classList.add('is-dragover');
  });
  document.addEventListener('drop', (event) => {
    const target = event.target.closest('[data-item-id]');
    if (!target || !state.draggedItemId) return;
    event.preventDefault();
    const source = locateItem(state.draggedItemId);
    const destination = locateItem(target.dataset.itemId);
    if (!source || !destination || source.rule !== destination.rule) return;
    moveItem(source.rule, source.index, destination.index);
  });

  $('#image-picker').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith(state.fileType + '/')) {
      showMessage('请选择对应类型的文件', 'error');
      return;
    }
    const url = URL.createObjectURL(file);
    if (state.imageTargetId) {
      const found = locateItem(state.imageTargetId);
      Object.assign(found.item, { name: file.name, url });
      markDirty();
      render();
    } else {
      addItem(state.activeRuleId, state.fileType, { name: file.name, url });
    }
  });

  function newRule(trigger, index = 0) {
    return {
      id: crypto.randomUUID(),
      day: trigger === 'delay' ? (state.delayUnit === 'second' ? '3600' : '60') : String(index + (trigger === 'daily' ? 1 : 0)),
      time: trigger === 'delay' ? '' : '10:00',
      items: [{ id: crypto.randomUUID(), type: 'text', value: '' }],
    };
  }

  $('#add-rule').addEventListener('click', () => {
    state.rules.push(newRule(state.trigger, state.rules.length));
    markDirty();
    render();
    requestAnimationFrame(() => document.querySelector('.rule-card:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  });

  const config = pageConfig;
  const triggerName = (type) => ({ daily: '每日触达', delay: '延迟触达', weekly: '每周触达' })[type];
  const namePrefix = '初中猿辅导新粉SOP-正常版-';
  const rows = [
    { id: 'daily', name: namePrefix + '第1至38天', trigger: 'daily', description: '第1至38天定时触达，按原表第一/第二话术分别对应斜杠前后时间，保留原文、配图及发送顺序。8处雷达按用户确认选择素材1122。',
      draft: true, online: true, rules: [] },
    { id: 'delay', name: namePrefix + '当天触达', trigger: 'delay', delayUnit: 'second', description: '新粉通过后触达。欢迎语由主工作流即时发送，当天后续两段分别在启动后1800秒和3600秒触达。各延迟值以同一次SOP启动为基准。',
      draft: true, online: false,
      rules: ['1800', '3600'].map((day) => ({ id: crypto.randomUUID(), day, time: '', items: [] })) },
  ];
  let page = 1;
  let query = '';
  let composing = false;
  let selectedRow;
  let returnFocus;

  function renderList() {
    const filtered = rows.filter((row) => [row.name, row.description,
      ...row.rules.flatMap((rule) => rule.items.map((item) => item.value || item.name))
    ].some((value) => value?.toLowerCase().includes(query)));
    const size = config.table.pagination.pageSize;
    const last = Math.max(1, Math.ceil(filtered.length / size));
    page = Math.min(page, last);
    $('#records').innerHTML = filtered.slice((page - 1) * size, page * size).map((row) => `
      <tr data-row="${row.id}">${config.table.columns.map(({ key, ellipsis }) => {
        if (key === 'status') return `<td><div class="status-pair">${[['draft', '草稿'], ['online', '线上']].map(([field, title]) =>
          `<label>${title}<button type="button" class="switch" role="switch" aria-checked="${row[field]}" aria-label="${esc(row.name)} ${title}开关" data-switch="${field}"></button></label>`).join('')}</div></td>`;
        if (key === 'tasks') return '<td>' + taskCell(row) + '</td>';
        if (key === 'actions') return `<td><div class="row-actions">${config.table.rowActions.map(({ key, label }) =>
          `<button type="button" data-row-action="${key}" aria-label="${label} ${esc(row.name)}">${label}</button>`).join('')}</div></td>`;
        const value = key === 'trigger' ? triggerName(row.trigger) : key === 'sopType' ? (row.sopType === 'group' ? '群 SOP' : '单聊 SOP') : row[key];
        return `<td ${ellipsis ? `title="${esc(value)}"` : ''}>${esc(value)}</td>`;
      }).join('')}</tr>`).join('') || `<tr><td class="empty" colspan="${config.table.columns.length}">${searchEmpty(query ? '未找到匹配的 SOP' : '暂无 SOP 记录')}</td></tr>`;
    $('#pagination').innerHTML = `<button type="button" aria-label="上一页" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>‹</button><button type="button" aria-current="page" aria-label="第 ${page} 页" data-page="${page}">${page}</button><button type="button" aria-label="下一页" data-page="${page + 1}" ${page === last ? 'disabled' : ''}>›</button>`;
  }

  const drawer = $('.drawer');
  const scrim = $('.scrim');
  function showTab(tab) {
    $('#basic-panel').hidden = tab !== 'basic';
    $('#rules-panel').hidden = tab !== 'rules';
    drawer.querySelectorAll('[data-tab]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.tab === tab);
    });
  }

  function updateBasicCounts() {
    $('#sop-name-count').textContent = graphemeLength($('#sop-name').value) + '/100';
    $('#sop-description-count').textContent = graphemeLength($('#sop-description').value) + '/1000';
  }

  function openDrawer(mode, row) {
    returnFocus = document.activeElement;
    selectedRow = row;
    Object.assign(state, {
      trigger: row?.trigger || 'daily', delayUnit: row?.delayUnit || 'minute', dirty: false, addMenuRuleId: null,
      rules: row?.rules.length ? structuredClone(row.rules) :
        [],
      rulesByTrigger: new Map(),
    });
    if (!state.rules.length && mode !== 'detail') state.rules = [newRule(state.trigger)];
    drawer.dataset.mode = mode;
    $('#drawer-title').textContent = { create: '新建定时触达SOP', edit: '编辑 SOP 内容', detail: 'SOP详情' }[mode];
    $('#sop-name').value = row?.name || '';
    $('#sop-description').value = row?.description || '';
    updateBasicCounts();
    $('#sop-trigger').value = state.trigger;
    $('#save').hidden = mode === 'detail';
    $('#sop-type').value = row?.sopType || 'single';
    $('#sop-type').disabled = mode === 'detail';
    $('#cancel').textContent = mode === 'detail' ? '关闭' : '取消';
    $('#sop-name').readOnly = $('#sop-description').readOnly = mode === 'detail';
    $('#sop-trigger').disabled = mode !== 'create';
    $('#workspace').inert = true;
    drawer.hidden = scrim.hidden = false;
    showTab('basic');
    render();
    $('.drawer-close').focus();
  }

  let disposeRuleTimePickers = [];

  function unmountRuleTimePickers() {
    disposeRuleTimePickers.forEach((dispose) => dispose());
    disposeRuleTimePickers = [];
  }

  function closeDrawer() {
    if (state.dirty && !window.confirm('当前修改尚未保存，确认放弃修改吗？')) return;
    unmountRuleTimePickers();
    drawer.hidden = scrim.hidden = true;
    $('#workspace').inert = false;
    (returnFocus?.isConnected ? returnFocus : $('#create')).focus();
  }

  const renderRules = render;
  render = function renderDrawerRules() {
    unmountRuleTimePickers();
    renderRules();
    const readOnly = drawer.dataset.mode === 'detail';
    disposeRuleTimePickers = Array.from(drawer.querySelectorAll('[data-rule-time-picker]'), (element) => {
      const rule = getRule(element.closest('[data-rule-id]').dataset.ruleId);
      return window.mountOutreachRuleTimePicker(element, {
        id: 'time-' + rule.id,
        initialValue: rule.time,
        popupHost: drawer,
        readOnly,
        onChange: (time) => { rule.time = time; markDirty(); },
      });
    });
    $('#schedule-hint').textContent = state.trigger === 'weekly' ? '第 0 周为用户添加当周，第 1 周为添加后的下一周。' :
      state.trigger === 'daily' ? '第 0 天为用户添加当天，第 1 天为次日。' : '延迟时长从任务触发时间起算。';
    if (!state.rules.length) $('#rules-root').textContent = '当前示例未提供完整触达规则。';
    if (drawer.dataset.mode === 'detail') {
      $('#rules-root').querySelectorAll('input, textarea, select, button, [draggable]').forEach((element) => {
        if (element.matches('input, textarea')) element.readOnly = true;
        if (element.matches('select')) element.disabled = true;
        if (element.matches('button') && !['preview', 'collapse-item'].includes(element.dataset.action)) element.disabled = true;
        if (element.hasAttribute('draggable')) element.draggable = false;
      });
    }
  };

  $('#save').addEventListener('click', () => {
    const name = $('#sop-name').value.trim();
    if (!name) {
      showTab('basic');
      $('#sop-name').reportValidity();
      $('#sop-name').focus();
      showMessage('请输入 SOP 名称', 'error');
      return;
    }
    if (!$('#sop-description').value.trim()) {
      showTab('basic');
      $('#sop-description').focus();
      showMessage('请输入 SOP 描述', 'error');
      return;
    }
    if (!validate()) {
      showTab('rules');
      showMessage('请检查触达时间及发送内容', 'error');
      return;
    }
    const values = { name, trigger: state.trigger, delayUnit: state.delayUnit, sopType: $('#sop-type').value, description: $('#sop-description').value.trim(), rules: structuredClone(state.rules) };
    if (selectedRow) Object.assign(selectedRow, values);
    else rows.unshift({ ...values, id: crypto.randomUUID(), draft: true, online: true });
    state.dirty = false;
    renderList();
    closeDrawer();
    showMessage('SOP 已保存');
  });

  $('#basic-panel').addEventListener('submit', (event) => event.preventDefault());
  $('#basic-panel').addEventListener('input', () => { markDirty(); updateBasicCounts(); });
  $('#sop-trigger').addEventListener('change', (event) => {
    state.rulesByTrigger.set(state.trigger, state.rules);
    state.trigger = event.target.value;
    state.rules = state.rulesByTrigger.get(state.trigger) || [newRule(state.trigger)];
    render();
  });
  drawer.querySelectorAll('[data-tab]').forEach((tab) => tab.addEventListener('click', () => showTab(tab.dataset.tab)));
  $('.drawer-close').addEventListener('click', closeDrawer);
  $('#cancel').addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (event) => {
    if ($('#task-drawer').open || $('#task-overlay').open || $('#audience-drawer').open) return;
    if (event.key === 'Tab') {
      const dialog = $('#modal-layer [role="dialog"], #modal-layer [role="alertdialog"]') ||
        (!drawer.hidden ? drawer : null);
      if (!dialog) return;
      const focusable = [...dialog.querySelectorAll('button, input, select, textarea, summary, video[controls]')]
        .filter((element) => !element.disabled && element.getClientRects().length);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!dialog.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
      return;
    }
    if (event.key !== 'Escape' || event.defaultPrevented || drawer.querySelector('select:open, .rule-time-popup:not(.ant-picker-dropdown-hidden)')) return;
    if ($('#modal-layer').children.length) {
      if ($('#dismiss-delete')) { $('#dismiss-delete').click(); return; }
      const opener = $('#modal-layer').returnFocus;
      $('#modal-layer').replaceChildren();
      opener?.focus();
    } else if (!drawer.hidden) closeDrawer();
    else if (document.activeElement === $('#search') && !composing) {
      $('#search').value = '';
      applySearch();
    }
  });

  function searchEmpty(message, compact = false) {
    const size = compact ? 64 : 100;
    return `<div class="outreach-search-empty" role="status"><img src="../batch-debug/empty-state.png" width="${size}" height="${size}" alt=""><p>${esc(message)}</p></div>`;
  }

  function applySearch() {
    query = $('#search').value.trim().toLowerCase();
    page = 1;
    renderList();
  }

  const search = $('#search');
  search.addEventListener('compositionstart', () => { composing = true; });
  search.addEventListener('compositionend', () => { composing = false; applySearch(); });
  search.addEventListener('input', applySearch);
  $('.search-box').addEventListener('submit', (event) => { event.preventDefault(); if (!composing) applySearch(); });
  $('#create').addEventListener('click', () => openDrawer('create'));

  $('#records').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const row = rows.find((entry) => entry.id === button.closest('tr').dataset.row);
    if (button.dataset.switch) {
      const field = button.dataset.switch;
      row[field] = !row[field];
      button.setAttribute('aria-checked', row[field]);
      showMessage('状态已更新');
      return;
    }
    if (button.hasAttribute('data-view-tasks')) {
      openTaskDetails(row, 'batches');
      return;
    }
    if (button.dataset.audienceStatus) {
      const status = button.dataset.audienceStatus;
      showAudience(row, audienceFor(row, status), status);
      return;
    }
    if (button.dataset.rowAction === 'statistics') {
      $('#stats-search').value = row.name;
      switchView('statistics');
      return;
    }
    if (button.dataset.rowAction === 'delete') {
      if (row.draft || row.online) {
        showMessage('请先关闭草稿和线上后再删除', 'error');
        return;
      }
      openDelete(row, button);
      return;
    }
    openDrawer(button.dataset.rowAction, row);
  });

  function openDelete(row, opener) {
    const layer = $('#modal-layer');
    layer.returnFocus = opener;
    layer.innerHTML = `<div class="modal-backdrop"><section class="modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description">
      <header class="modal-head"><h2 id="delete-title">删除 SOP</h2></header>
      <div class="modal-body" id="delete-description">确定删除「${esc(row.name)}」？删除后不可恢复。</div>
      <footer class="modal-footer"><button class="button button-secondary" type="button" id="dismiss-delete">取消</button>
      <button class="button button-primary danger-button" type="button" id="confirm-delete">删除</button></footer>
    </section></div>`;
    $('#workspace').inert = true;
    $('#dismiss-delete').focus();
    const dismiss = (deleted) => {
      layer.replaceChildren();
      $('#workspace').inert = false;
      (deleted ? $('#create') : opener).focus();
    };
    $('#dismiss-delete').addEventListener('click', () => dismiss(false));
    $('#confirm-delete').addEventListener('click', () => {
      rows.splice(rows.indexOf(row), 1);
      renderList();
      dismiss(true);
      showMessage('SOP 已删除');
    });
  }

  $('#pagination').addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    page = Number(button.dataset.page);
    renderList();
    $('#pagination [aria-current]').focus();
  });

  $('#page-title').textContent = config.page.title;
  $('#breadcrumb').textContent = config.page.breadcrumb.join(' / ');
  search.placeholder = config.toolbar.search.placeholder;
  search.setAttribute('aria-label', search.placeholder);
  $('#create span').textContent = config.toolbar.primaryAction.label;
  $('#columns').innerHTML = config.table.columns.map(({ width }) => `<col style="width:${width}%">`).join('');
  $('#headers').innerHTML = config.table.columns.map(({ title }) => `<th scope="col">${esc(title)}</th>`).join('');
  const taskDrawer = $('#task-drawer');
  const taskBody = $('#task-body');
  const taskOverlay = $('#task-overlay');
  const audienceDrawer = $('#audience-drawer');
  const bjTime = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short'});
  const displayTime = (timestamp) => bjTime.format(timestamp);
  const minute = 60000;
  const now = Date.now();
  const todayInBeijing = displayTime(now).slice(0, 10);
  const dayStart = Date.parse(todayInBeijing + "T00:00:00+08:00");
  const customers = ['陈同学家长', '李同学家长', '王同学家长', '赵同学家长', '刘同学家长', '林同学家长']
    .map((name, index) => ({id: 'customer-' + index, name, account: '课程顾问 ' + (index % 2 + 1),
      added: Math.max(dayStart, now - (index + 1) * 60 * minute), projectTag: index % 2 ? '试听' : '新粉', wecomTag: index % 2 ? '已沟通' : '待跟进'}));
  const groups = ['自然拼读 · 试听服务群', '自然拼读 · 课后回放群', '英语试听预约群', '语数思维学习服务群', '一年级阅读答疑群', '练习册资源服务群']
    .map((name, index) => ({id: 'group-' + index, name, members: 2, account: '课程顾问 ' + (index % 2 + 1)}));
  const batches = [
    {id: 'sample-pending', sop: 'daily', created: now - 5 * minute, triggerAt: now + 120 * minute, status: '待执行', targets: customers.slice(0, 4)},
    {id: 'sample-stopped', sop: 'daily', created: now - 85 * minute, triggerAt: now - 40 * minute, status: '已终止', targets: customers.slice(0, 2)},
    {id: 'sample-running', sop: 'daily', created: now - 90 * minute, triggerAt: null, status: '执行中', targets: customers.slice(2, 5)},
    {id: 'sample-done', sop: 'daily', created: now - 9 * 1440 * minute, triggerAt: null, status: '已完成', targets: customers.slice(3)},
  ];
  const sampleRule = {id: 'weekly-reminder', day: '0', weekday: '1', time: '10:00',
    items: [{id: 'weekly-reminder-text', type: 'text', value: '本周学习计划已更新，请查阅。'}]};
  rows.push({id: 'weekly-demo', name: '每周学习提醒（示例）', trigger: 'weekly', description: '按添加当周安排学习提醒',
    draft: true, online: true, rules: [sampleRule]});
  const sampleBatch = {id: 'weekly-example-task', sop: 'weekly-demo', created: now - 180 * minute,
    triggerAt: null, status: '已完成', targets: customers.slice(0, 2)};
  batches.push(sampleBatch);
  rows.push({id: 'group-demo', name: '试听服务群课前提醒（示例）', trigger: 'delay', sopType: 'group',
    description: '在试听前向目标群发送课前提醒', draft: true, online: true,
    rules: [{id: 'group-reminder', day: '10', time: '', items: [{type: 'text', value: '试听课即将开始，请提前准备学习设备。'}]}]});
  rows.push({id: 'group-replay-demo', name: '课后回放群提醒（示例）', trigger: 'delay', sopType: 'group',
    description: '向目标群发送课后回放提醒', draft: true, online: true,
    rules: [{id: 'group-replay-reminder', day: '10', time: '', items: [{type: 'text', value: '本节课的回放已发布，欢迎在课程页面查看。'}]}]});
  const receipts = sampleBatch.targets.map((target, index) => ({
    sop: sampleBatch.sop, created: sampleBatch.created, ruleId: sampleRule.id, target, planned: now - 120 * minute,
    channel: '企微官方群发', status: index ? '发送失败' : '已发送',
    callback: now - 110 * minute, reason: index ? '未知原因' : '',
  }));

  const sendingStates = ['待执行', '发送中', '已发送', '发送失败', '已跳过'];
  const sendingMetrics = ['应发次数', ...sendingStates.slice(1)];
  const sendingTones = ['total', 'brand', 'success', 'danger', 'total'];
  const demoSendingRules = ['第 1 天 10:00', '家长回复后', '第 2 天 10:00', '第 3 天 10:00'].map((label, index) => ({
    id: 'sending-demo-' + index, label, day: [1, null, 2, 3][index], time: '10:00', items: index === 1 ? [
      {type: 'text', value: '结合孩子年级和拼读基础，匹配试听邀约技能及课程介绍；确认意愿后再推荐小测和试听资料。'},
      {type: 'image', name: '自然拼读学习路径图', url: './assets/preview-phonics.png'},
      {type: 'radar', value: '自然拼读试听资料', url: './assets/preview-phonics.png', cover: './assets/preview-phonics.png', source: 'SOP 规则'},
      {type: 'audio', url: './assets/preview-voice.wav'},
      {type: 'video', name: '自然拼读示范', url: './assets/preview-phonics.webm', cover: './assets/preview-phonics.png'},
    ] : [{type: 'text', value: ['您好，请问孩子现在上几年级？', '', '这里有一份试听资料，欢迎查阅。', '请问试听资料是否已收到？'][index]}],
  }));
  receipts.push(...demoSendingRules.flatMap((rule, index) => customers.map((target, slot) => {
    const status = sendingStates[(index + slot) % (sendingStates.length - 1)];
    return {sop: 'daily', created: now - 60 * minute, ruleId: rule.id, target, planned: now + (status === '待执行' ? 60 : -30) * minute,
      channel: '企微官方群发', status, callback: ['已发送', '发送失败'].includes(status) ? now - 20 * minute : null,
      reason: status === '发送失败' ? '未知原因' : ''};
  })));

  function sendingRecords(row, matchesDate = dateMatches) {
    return receipts.filter((record) => record.sop === row.id &&
      matchesDate(row.sopType === 'group' ? record.created : record.target.added));
  }

  function sendingRules(row, records) {
    const configured = row.id === 'daily' && !row.rules.length ? demoSendingRules : row.rules;
    const rules = new Map(configured.map((rule) => [rule.id, rule]));
    records.forEach(({ruleId}) => {
      if (!rules.has(ruleId)) rules.set(ruleId, demoSendingRules.find(({id}) => id === ruleId) ||
        {id: ruleId, label: '历史规则', items: []});
    });
    return rules;
  }

  function sendingRuleName(row, rule) {
    return rule.label || ruleLabel(row, rule);
  }

  function sendingChannels(row, records) {
    const channels = [...new Set(records.map(({channel}) => channel))];
    return channels.join('、') || (row.trigger === 'delay' ? '自有发送工具' : '企微官方群发');
  }

  const taskTabs = [['sending', '发送详情'], ['creation', '创建记录'], ['batches', '单次任务']];
  let taskContext;
  let taskOrigin;
  let wizard;

  function batchStatus(batch) {
    return batch.status === '待执行' && batch.triggerAt <= Date.now() ? '执行中' : batch.status;
  }

  function batchAction(batch) {
    const status = batchStatus(batch);
    if (status === '待执行' && batch.triggerAt) return '取消定时触发';
    if (status === '执行中' && batch.targets.length) return '批量终止';
    return '';
  }

  function taskStatusTag(status, reason = '') {
    const tone = {
      '待执行': 'brand',
      '执行中': 'brand',
      '已终止': 'neutral',
      '已完成': 'success',
      '执行失败': 'danger',
      '已发送': 'success',
      '发送失败': 'danger',
      '发送中': 'brand',
    }[status] || 'neutral';
    const details = reason ? ` tabindex="0" title="${esc(reason)}" aria-label="${esc(status + '：' + reason)}"` : '';
    return `<span class="batch-status-tag batch-status-tag--${tone}"${details}>${esc(status)}</span>`;
  }

  function audienceFor(row, status) {
    const targets = batches.filter((batch) => batch.sop === row.id && batchStatus(batch) === status)
      .flatMap((batch) => batch.targets);
    return [...new Map(targets.map((target) => [target.id, target])).values()];
  }

  function taskCell(row) {
    if (!batches.some((batch) => batch.sop === row.id)) return '—';
    const unit = row.sopType === 'group' ? '群' : '人';
    const links = ['待执行', '执行中'].map((status) => {
      const count = audienceFor(row, status).length;
      return status + ' ' + (count ? `<button class="task-link" type="button" data-audience-status="${status}">${count} ${unit}</button>` : '0 ' + unit);
    });
    return `<button class="task-link" type="button" data-view-tasks>查看任务</button><div class="task-counts">${links.join(' · ')}</div>`;
  }

  function taskTable(headers, lines, empty = '暂无记录') {
    return `<div class="task-table-wrap"><table class="task-table"><thead><tr>${headers.map((title) => `<th scope="col">${title}</th>`).join('')}</tr></thead><tbody>
      ${lines.map((cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('') || `<tr><td class="empty" colspan="${headers.length}">${empty}</td></tr>`}
      </tbody></table></div>`;
  }

  function openTaskDetails(row, tab) {
    taskContext = {row, tab};
    wizard = null;
    $('#wizard-actions').hidden = true;
    $('.task-footer .task-close').hidden = false;
    $('#task-title').textContent = row.name;
    renderTaskDetails();
    if (!taskDrawer.open) {
      taskOrigin = document.activeElement;
      taskDrawer.showModal();
    }
  }

  function dateMatches(timestamp) {
    const date = displayTime(timestamp).slice(0, 10);
    return (!$('#stats-from').value || date >= $('#stats-from').value) && (!$('#stats-to').value || date <= $('#stats-to').value);
  }

  const creationStatusTones = {
    '待执行': 'brand', '执行中': 'brand', '已完成': 'success', '已暂停': 'warning',
    '已终止': 'stopped', '执行失败': 'danger', '未创建': 'neutral',
  };
  const creationSources = ['人工创建', 'Agent 创建', '单次任务'];
  const unassignedCustomers = ['何女士', '孙先生'].map((name, index) => ({
    id: 'unassigned-' + index, name, account: '课程顾问 1', added: Math.max(dayStart, now - 60 * minute),
  }));
  const customerCohort = [...customers, ...unassignedCustomers];
  const agentCreationExamples = ['已暂停', '已完成', '已完成'].map((status, index) => ({
    sop: 'daily', target: customers[index], created: now - (120 + index) * minute,
    source: 'Agent 创建', status,
  }));

  function creationRecords(row, matchesDate = dateMatches) {
    const manual = batches.filter((batch) => batch.sop === row.id && batchStatus(batch) !== '待执行' && !batch.triggerCancelled).flatMap((batch) =>
      batch.targets.map((target) => ({
        target, created: batch.triggerAt ?? batch.created, source: '单次任务',
        status: batch.targetStatuses?.[target.id] ?? batchStatus(batch),
      })));
    const agent = agentCreationExamples.filter(({sop}) => sop === row.id);
    return [...manual, ...agent].filter(({target, created}) =>
      matchesDate(row.sopType === 'group' ? created : target.added));
  }

  function creationFilter(id, label, options) {
    return `<label for="${id}">${label}<select id="${id}" class="creation-select">${options.map(([value, title]) =>
      `<option value="${esc(value)}">${esc(title)}</option>`).join('')}</select></label>`;
  }

  function renderCreationPanel(content, group) {
    taskContext.creationDate = $('#stats-to').value || $('#stats-from').value || todayInBeijing;
    const states = Object.keys(creationStatusTones).filter((status) => !group || status !== '未创建');
    content.innerHTML = `<p class="creation-date">${group ? '按任务创建日期' : '按进粉日期'} · ${esc(taskContext.creationDate)}</p>
      <div id="creation-summary" class="creation-summary"></div>
      <div class="task-filters creation-filters">
        ${group ? '' : creationFilter('creation-exists', '创建情况', [['', '全部用户'], ['已创建', '已创建'], ['未创建', '未创建']])}
        ${creationFilter('creation-source', '创建来源', [['', '全部来源'], ...creationSources.map((source) => [source, source])])}
        ${creationFilter('creation-status', '任务状态', [['', '全部状态'], ...states.map((state) => [state, state])])}
      <button type="button" class="button button-secondary" id="reset-creation-filters">清空筛选</button>
      </div><div id="creation-results"></div>`;
    $('#reset-creation-filters').onclick = () => {
      $('#reset-creation-filters').parentElement.querySelectorAll('select').forEach((select) => { select.value = ''; });
      renderCreation();
    };
    renderCreation();
  }

  function renderTaskDetails() {
    hideSendingPreview();
    const {row, tab} = taskContext;
    const group = row.sopType === 'group';
    const object = group ? '群' : '用户';
    taskBody.innerHTML = `<nav class="section-tabs task-tabs" aria-label="SOP 详情视图">${taskTabs.map(([key, label]) =>
      `<button type="button" data-task-tab="${key}" aria-pressed="${tab === key}">${label}</button>`).join('')}</nav><div id="task-content"></div>`;
    const content = $('#task-content');
    if (tab === 'batches') {
      const items = batches.filter((batch) => batch.sop === row.id).sort((a, b) => b.created - a.created);
      content.innerHTML = taskTable(['创建时间', '触发时间', object + '数', '执行状态', '操作'], items.map((batch) => [
          `<span class="batch-created-time">${displayTime(batch.created)}</span>`, batch.triggerAt ? displayTime(batch.triggerAt) : '立即触发',
          `<button type="button" class="task-link underlined" data-batch-audience="${batch.id}" aria-label="查看 ${batch.targets.length} ${object}的名单">${batch.targets.length}</button>`,
          taskStatusTag(batchStatus(batch)), batchAction(batch) ?
            `<button class="task-link task-danger" type="button" data-stop="${batch.id}">${batchAction(batch)}</button>` : '—',
        ]), '暂无单次任务');
    } else if (tab === 'creation') {
      renderCreationPanel(content, group);
    } else {
      renderSendingPanel(content, row);
    }
  }

  function sendingCounts(records) {
    return [records.filter(({status}) => status !== '已跳过').length, ...sendingStates.slice(1).map((state) => records.filter(({status}) => status === state).length)];
  }

  const sopTaskLabels = ['实际创建次数', '实际完成次数', '执行中', '已暂停', '已终止'];
  function sopTaskMetrics(records) {
    return [records.length, ...['已完成', '执行中', '已暂停', '已终止'].map((state) =>
      records.filter(({status}) => status === state).length)];
  }

  function renderSendingPanel(content, row) {
    const group = row.sopType === 'group';
    const date = $('#stats-to').value || $('#stats-from').value || todayInBeijing;
    const records = sendingRecords(row);
    const taskCounts = sopTaskMetrics(creationRecords(row));
    const ruleMap = sendingRules(row, records);
    const rules = [...ruleMap.values()];
    const name = (rule) => sendingRuleName(row, rule);
    const counts = sendingCounts(records);
    content.innerHTML = `<p class="creation-date">${group ? '按任务创建日期' : '按进粉日期'} · ${esc($('#stats-from').value || date)} 至 ${esc(date)}</p>
      <section class="sending-summary"><h3>SOP 任务统计</h3><div class="sending-metrics">${sopTaskLabels.map((label,index) =>
        `<div><span>${label}</span><strong>${taskCounts[index]}</strong></div>`).join('')}</div></section>
      <section class="sending-summary"><h3>发送次数</h3><div class="sending-metrics">${sendingMetrics.map((label, index) =>
        `<div><span>${label}${label === '已发送' ? ' <button class="sending-help" type="button" aria-describedby="sending-help-copy" aria-label="已发送判定口径">?</button><span class="sending-help-copy" id="sending-help-copy" role="tooltip">收到渠道成功回执才计为已发送。</span>' : ''}</span>
        <strong class="sending-count--${sendingTones[index]}">${counts[index]}</strong></div>`).join('')}</div></section>
      <section class="sending-rule-summary"><h3>规则执行情况</h3>${taskTable(['发送规则', ...sendingMetrics], rules.map((rule) => {
        const matches = records.filter(({ruleId}) => ruleId === rule.id);
        return [`<strong>${esc(name(rule))}</strong><small>${esc(sendingChannels(row, matches))}</small>`, ...sendingCounts(matches)];
      }), '暂无发送规则')}</section>
      <section class="sending-records"><h3>发送记录</h3><div class="task-filters creation-filters">
        ${creationFilter('sending-rule', '发送规则', [['', '全部规则'], ...rules.map((rule) => [rule.id, name(rule)])])}
        ${creationFilter('sending-status', '发送状态', [['', '全部记录'], ...sendingStates.map((state) => [state, state])])}
      <button type="button" class="button button-secondary" id="reset-sending-filters">清空搜索</button>
      </div><div id="sending-results"></div></section>`;
    const results = $('#sending-results');
    function renderResults() {
      hideSendingPreview();
      const selectedRule = $('#sending-rule').value;
      const selectedStatus = $('#sending-status').value;
      const visible = records.filter(({ruleId, status}) => (!selectedRule || ruleId === selectedRule) &&
        (!selectedStatus || status === selectedStatus)).sort((a, b) => b.planned - a.planned);
      results.innerHTML = taskTable(['接收对象', '规则内容', '计划时间', '发送状态', '回调时间', '发送渠道'], visible.map((record) => {
        const rule = ruleMap.get(record.ruleId);
        return [`<strong>${esc(record.target.name)}</strong><small>${esc(record.target.account)}</small>`,
          `<strong>${esc(name(rule))}</strong><button type="button" class="task-link sending-preview-link">查看详情</button>`,
          displayTime(record.planned),
          taskStatusTag(record.status, record.reason),
          record.callback ? displayTime(record.callback) : '-', esc(record.channel)];
      }), '暂无匹配的发送记录');
      results.querySelectorAll('.sending-preview-link').forEach((button, index) => {
        const rule = ruleMap.get(visible[index].ruleId);
        button.setAttribute('aria-label', '查看详情：' + name(rule));
        bindSendingPreview(button, rule, taskDrawer);
      });
    }
    $('#reset-sending-filters').onclick = () => {
      $('#sending-rule').value = $('#sending-status').value = '';
      renderResults();
    };
    $('#sending-rule').onchange = $('#sending-status').onchange = renderResults;
    renderResults();
  }

  let previewAnchor;
  let previewPinned = false;
  let previewDismissal;

  function hideSendingPreview() {
    clearTimeout(previewDismissal);
    $('#sending-preview')?.querySelectorAll('audio, video').forEach((media) => media.pause());
    $('#sending-preview')?.remove();
    previewAnchor?.setAttribute('aria-expanded', 'false');
    previewAnchor = null;
    previewPinned = false;
  }

  function schedulePreviewDismissal() {
    clearTimeout(previewDismissal);
    previewDismissal = setTimeout(() => {
      const preview = $('#sending-preview');
      if (!previewPinned && !preview?.matches(':hover, :focus-within') &&
          !previewAnchor?.matches(':hover, :focus-visible')) hideSendingPreview();
    }, 180);
  }

  function bindSendingPreview(button, rule, host) {
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.onmouseenter = button.onfocus = () => showSendingPreview(button, rule, host);
    button.onclick = () => {
      showSendingPreview(button, rule, host);
      previewPinned = true;
    };
    button.onmouseleave = button.onblur = schedulePreviewDismissal;
    button.onkeydown = (event) => {
      if (event.key === 'Tab' && !event.shiftKey && previewAnchor === button) {
        const control = $('#sending-preview')?.querySelector('a, button, input');
        if (control) { event.preventDefault(); control.focus(); }
      }
    };
  }

  function previewResource(value) {
    if (!value) return '';
    return /^(?:https?:\/\/|blob:|\.\/assets\/)/i.test(value) ? esc(value) : '';
  }

  function previewMessage(item) {
    const url = previewResource(item.url);
    const cover = previewResource(item.cover);
    const name = esc(item.name || item.value || '');
    if (item.type === 'text') return `<p class="chat-text">${name}</p>`;
    if (item.type === 'image') return url ? `<div class="chat-image"><img src="${url}" alt="${name}"><span hidden>图片不可用</span></div>`
      : '<p class="chat-text">图片不可用</p>';
    if (['radar', 'link'].includes(item.type)) return `<div class="chat-link-bubble">
      ${url ? `<a href="${url}" target="_blank" rel="noopener noreferrer" class="chat-link-card">
        ${cover ? `<img src="${cover}" alt="">` : ''}<span><strong>${name || '链接'}</strong><small>${url.startsWith('./') ? '本地示例资料' : url}</small></span></a>`
      : `<p class="chat-text">${name ? name + ' · ' : ''}链接不可用</p>`}
      ${item.source ? `<small>来源：${esc(item.source)}</small>` : ''}</div>`;
    if (['audio', 'voice', 'video'].includes(item.type)) {
      const video = item.type === 'video';
      const label = video ? '视频' : '语音';
      if (!url) return `<p class="chat-text">${label}不可播放</p>`;
      return `<div class="chat-player ${video ? 'chat-video' : 'chat-voice'}" data-chat-player>
        ${video ? `<video src="${url}" ${cover ? `poster="${cover}"` : ''} preload="metadata" playsinline aria-label="${name || label}"></video>` :
          `<audio src="${url}" preload="metadata"></audio>`}
        <div class="chat-playback"><button type="button" class="chat-play" aria-label="播放${label}">▶</button>
          <input type="range" min="0" max="100" value="0" step="0.1" aria-label="${label}播放进度">
          ${video ? '' : '<time>0:00</time>'}</div>
        <small class="chat-media-error" hidden>${label}不可播放</small></div>`;
    }
    return `<p class="chat-text">${name || '内容不可用'}</p>`;
  }

  function bindPreviewPlayback(preview) {
    preview.querySelectorAll('img').forEach((img) => {
      img.onerror = () => {
        img.hidden = true;
        if (img.nextElementSibling?.tagName === 'SPAN' && img.closest('.chat-image')) img.nextElementSibling.hidden = false;
      };
    });
    preview.querySelectorAll('[data-chat-player]').forEach((player) => {
      const media = player.querySelector('audio, video');
      const play = player.querySelector('button');
      const progress = player.querySelector('input');
      const duration = player.querySelector('time');
      const label = media.tagName === 'VIDEO' ? '视频' : '语音';
      const error = () => {
        player.querySelector('.chat-media-error').hidden = false;
        play.disabled = progress.disabled = true;
      };
      const update = () => {
        const playing = !media.paused && !media.ended;
        player.classList.toggle('is-playing', playing);
        play.textContent = playing ? 'Ⅱ' : '▶';
        play.setAttribute('aria-label', (playing ? '暂停' : '播放') + label);
        if (Number.isFinite(media.duration) && media.duration > 0) {
          progress.value = 100 * media.currentTime / media.duration;
          if (duration) {
            const seconds = Math.floor(media.duration);
            duration.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
          }
        }
      };
      for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'play', 'pause', 'ended']) media.addEventListener(event, update);
      media.addEventListener('error', error);
      play.onclick = () => {
        if (!media.paused) { media.pause(); return; }
        preview.querySelectorAll('audio, video').forEach((other) => { if (other !== media) other.pause(); });
        media.play().catch(() => { if (media.error) error(); });
      };
      progress.oninput = () => {
        if (Number.isFinite(media.duration)) media.currentTime = media.duration * Number(progress.value) / 100;
      };
      update();
    });
  }

  function showSendingPreview(button, rule, host) {
    clearTimeout(previewDismissal);
    if (previewAnchor === button) return;
    hideSendingPreview();
    previewAnchor = button;
    button.setAttribute('aria-expanded', 'true');
    const preview = document.createElement('aside');
    preview.id = 'sending-preview';
    preview.className = 'sending-chat-preview';
    preview.setAttribute('role', 'dialog');
    preview.setAttribute('aria-label', '规则内容预览');
    preview.innerHTML = '<strong>规则内容预览</strong><div class="chat-messages">' +
      (rule.items.length ? rule.items.map(previewMessage).join('') : '<p class="chat-text">暂无规则内容</p>') + '</div>';
    preview.onmouseenter = () => clearTimeout(previewDismissal);
    preview.onmouseleave = preview.onfocusout = schedulePreviewDismissal;
    host.append(preview);
    bindPreviewPlayback(preview);
    positionSendingPreview(preview, button, host);
  }

  function positionSendingPreview(preview, button, host) {
    preview.style.maxHeight = '';
    const anchor = button.getBoundingClientRect();
    const hostBounds = host.getBoundingClientRect();
    const below = innerHeight - anchor.bottom - 12;
    const above = anchor.top - 12;
    const placeBelow = preview.offsetHeight <= below || below >= above;
    preview.style.maxHeight = Math.max(0, placeBelow ? below : above) + 'px';
    const bounds = preview.getBoundingClientRect();
    preview.style.left = Math.max(hostBounds.left + 12, Math.min(anchor.left, hostBounds.right - bounds.width - 12)) + 'px';
    preview.style.top = (placeBelow ? anchor.bottom + 4 : anchor.top - bounds.height - 4) + 'px';
  }

  document.addEventListener('scroll', (event) => {
    const preview = $('#sending-preview');
    if (preview && previewAnchor && !preview.contains(event.target)) {
      positionSendingPreview(preview, previewAnchor, preview.parentElement);
    }
  }, true);

  document.addEventListener('pointerdown', (event) => {
    if (previewAnchor && !previewAnchor.contains(event.target) && !$('#sending-preview')?.contains(event.target)) hideSendingPreview();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !previewAnchor) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const anchor = previewAnchor;
    if ($('#sending-preview')?.contains(document.activeElement)) anchor.focus();
    hideSendingPreview();
  }, true);

  function renderCreation() {
    const row = taskContext.row;
    const group = row.sopType === 'group';
    const sourceFilter = $('#creation-source');
    const status = $('#creation-status').value;
    const exists = $('#creation-exists')?.value;
    const matchesDate = (timestamp) => displayTime(timestamp).slice(0, 10) === taskContext.creationDate;
    const records = creationRecords(row, matchesDate).sort((a, b) => b.created - a.created);
    const createdIds = new Set(records.map(({target}) => target.id));
    const cohort = customerCohort.filter(({added}) => matchesDate(added));
    const uncreated = cohort.filter(({id}) => !createdIds.has(id));
    $('#creation-summary').innerHTML = (group ? [
      ['已创建', createdIds.size, '群'], ['实际创建', records.length, '条'],
    ] : [
      ['新增用户', cohort.length, '人'], ['已创建', createdIds.size, '人'],
      ['未创建', uncreated.length, '人'], ['实际创建', records.length, '条'],
    ]).map(([label, value, unit]) => `<span>${label} <strong>${value}</strong> ${unit}</span>`).join('');

    const onlyUncreated = exists === '未创建' || status === '未创建';
    sourceFilter.disabled = onlyUncreated;
    if (onlyUncreated) sourceFilter.value = '';
    const eligible = onlyUncreated ? [] : records.filter((record) => !status || record.status === status);
    for (const option of sourceFilter.options) {
      const count = option.value ? eligible.filter(({source}) => source === option.value).length : eligible.length;
      option.textContent = `${option.value || '全部来源'}（${count}）`;
    }

    const selected = eligible.filter(({source}) => !sourceFilter.value || sourceFilter.value === source);
    if (!group && exists !== '已创建' && !sourceFilter.value && (!status || status === '未创建')) {
      selected.push(...uncreated.map((target) => ({target, status: '未创建'})));
    }
    const headers = [group ? '群' : '用户', '所属企微号', ...(group ? [] : ['添加时间']),
      'SOP 创建时间', '创建来源', '任务状态'];
    const lines = selected.map(({target, created, source, status: taskStatus}) => [
      esc(target.name), esc(target.account), ...(group ? [] : [displayTime(target.added)]),
      created ? displayTime(created) : '-', source ? esc(source) : '-',
      `<span class="creation-status-text creation-status-text--${creationStatusTones[taskStatus] || 'neutral'}">${esc(taskStatus)}</span>`,
    ]);
    $('#creation-results').innerHTML = taskTable(headers, lines, '暂无匹配的创建记录');
  }

  function showAudience(row, targets, status, batch) {
    const group = row.sopType === 'group';
    const timingLabel = batch ? (batch.triggerAt ? '定时触发' : '立即触发') : '任务状态';
    const timingValue = batch ? displayTime(batch.triggerAt ?? batch.created) : status;
    $('#audience-title').textContent = group ? '群名单' : '用户名单';
    const headers = group ? ['群名', '所属企微号', '任务状态'] : ['用户昵称', '所属企微号', '添加时间', '任务状态'];
    const lines = targets.map((target) => [
      esc(target.name), esc(target.account), ...(group ? [] : [displayTime(target.added)]),
      taskStatusTag(batch?.targetStatuses?.[target.id] ?? status),
    ]);
    $('#audience-body').innerHTML = `<dl class="audience-summary">
      <div class="audience-sop"><dt>SOP 名称</dt><dd>${esc(row.name)}</dd></div>
      <div><dt>${timingLabel}</dt><dd>${esc(timingValue)}</dd></div>
      <div><dt>${group ? '群数' : '用户人数'}</dt><dd>${targets.length} ${group ? '群' : '人'}</dd></div>
    </dl>${taskTable(headers, lines, group ? '暂无群名单' : '暂无用户名单')}`;
    audienceDrawer.showModal();
  }

  function confirmStop(batch) {
    const action = batchAction(batch);
    if (!action) return;
    const cancelTrigger = action === '取消定时触发';
    const description = cancelTrigger ? '取消后，该任务将不再按计划触发。' :
      '终止后，已关联对象的 SOP 将停止后续发送，已产生的记录会保留。';
    taskOverlay.innerHTML = `<header class="modal-head"><h2 id="stop-title">${action}？</h2></header>
      <div class="modal-body"><p id="stop-description">${description}</p></div>
      <footer class="modal-footer">
        <button class="button button-secondary button-secondary-filled" type="button" data-overlay-close autofocus>取消</button>
        <button class="button button-primary danger-button" type="button" id="confirm-stop">确认${action}</button>
      </footer>`;
    taskOverlay.setAttribute('aria-labelledby', 'stop-title');
    taskOverlay.setAttribute('aria-describedby', 'stop-description');
    taskOverlay.showModal();
    $('#confirm-stop').onclick = () => {
      const canStop = batchAction(batch) === action;
      if (canStop) {
        batch.triggerCancelled = cancelTrigger;
        if (!cancelTrigger) {
          batch.targetStatuses = Object.fromEntries(batch.targets.map(({id}) => {
            const status = batch.targetStatuses?.[id];
            return [id, ['已完成', '已终止', '执行失败'].includes(status) ? status : '已终止'];
          }));
        }
        batch.status = '已终止';
      }
      taskOverlay.close();
      renderTaskDetails();
      renderList();
      renderStatistics();
      $('.task-close').focus();
      showMessage(canStop ? (cancelTrigger ? '已取消定时触发' : '已批量终止') : cancelTrigger && batchAction(batch) === '批量终止' ? '任务已开始执行，请重新确认是否批量终止' : '任务状态已变化，请刷新后重试', canStop ? 'success' : 'error');
    };
  }

  function openWizard() {
    wizard = {step: 1, mode: 'immediate', schedule: '', sop: '', targets: new Set(), audience: wizardRecipientState()};
    taskContext = null;
    taskOrigin = document.activeElement;
    $('#task-title').textContent = '新建单次 SOP';
    renderWizard();
    taskDrawer.showModal();
  }

  function wizardRecipientState() {
    return {subject: '', accounts: new Set(), tags: new Map(), from: '', to: '', query: '',
      excluded: new Set(), addedTargets: new Set()};
  }

  function wizardChoice(name, value, label, description, selected, locked = false) {
    return `<label class="wizard-choice"><input type="radio" name="${name}" value="${value}"
      ${selected ? 'checked' : ''} ${locked ? 'disabled' : ''}>
      <span><strong>${label}</strong><small>${description}</small></span></label>`;
  }

  function wizardTriggerAt() {
    return wizard.mode === 'scheduled' ? Date.parse(wizard.schedule + '+08:00') : Date.now();
  }

  function wizardRuleSchedule(row, rule, start) {
    if (!Number.isFinite(start) || rule.day == null) return null;
    if (row.trigger === 'delay') return start + Number(rule.day) * (row.delayUnit === 'second' ? 1000 : minute);
    const day = Date.parse(displayTime(start).slice(0, 10) + 'T00:00:00+08:00');
    const [hour, minutes] = (rule.time || '').split(':').map(Number);
    if (!Number.isFinite(minutes)) return null;
    const offset = row.trigger === 'weekly'
      ? Number(rule.day) * 7 + Number(rule.weekday || 1) - 1 - ((new Date(day + 8 * 3600000).getUTCDay() + 6) % 7)
      : Number(rule.day);
    return day + (offset * 1440 + hour * 60 + minutes) * minute;
  }

  function wizardRulePreview(row) {
    const rules = [...sendingRules(row, []).values()];
    const start = wizardTriggerAt();
    return `<div class="wizard-template-summary"><strong>${esc(row.name)}</strong><span>${triggerName(row.trigger)} · ${rules.length} 条规则</span></div>
      ${rules.map((rule) => {
        const planned = wizardRuleSchedule(row, rule, start);
        const skipped = planned !== null && planned < start;
        return `<article class="wizard-rule ${skipped ? 'is-skipped' : ''}"><strong>${esc(sendingRuleName(row, rule))}</strong>
          ${planned !== null ? `<small>${displayTime(planned)}${skipped ? ' · 已跳过' : ''}</small>` : ''}
          <p>${esc(rule.items.map((item) => item.type === 'text' ? item.value :
            '【' + labelFor(item.type) + '】' + (item.name || item.value || '')).join('\n') || '暂无发送内容')}</p></article>`;
      }).join('') || '<p class="task-hint">暂无触达规则</p>'}`;
  }

  const wizardTagFields = {includeProject: ['项目标签', 'projectTag'], includeWecom: ['企微标签', 'wecomTag']};
  const wizardSubjects = new Map([['王朝霞图书', ['课程顾问 1', '课程顾问 3']], ['猿辅导课包', ['课程顾问 2']]]);

  function recipientIcon(name) {
    return `<img src="./assets/recipient-${name}.svg" alt="">`;
  }

  function wizardTagSummary(key) {
    const selected = [...(wizard.audience.tags.get(key) || [])];
    const icon = key === 'includeProject' ? 'blue' : 'green';
    $(`[data-tag-summary="${key}"]`).innerHTML = selected.map((value) =>
      `<button type="button" class="wizard-tag-chip" data-remove-tag="${key}" value="${esc(value)}" aria-label="移除 ${esc(value)}">${esc(value)}${recipientIcon(icon)}</button>`).join('');
    $(`[data-tag-count="${key}"]`).textContent = selected.length ? `已选${selected.length}个标签` : '';
  }

  function wizardTagField(key) {
    const [label] = wizardTagFields[key];
    return `<div class="wizard-tag-field"><span>${label}</span>
      <button type="button" class="recipient-control" data-pick-tag="${key}" aria-label="选择${label}" disabled>
        选择标签 <span data-tag-count="${key}"></span>${recipientIcon('tag')}</button>
      <div class="wizard-tag-chips" data-tag-summary="${key}"></div></div>`;
  }

  function resetRecipientAdjustments() {
    const state = wizard.audience;
    state.excluded.clear();
    state.addedTargets.clear();
    renderTargets();
  }

  const wizardTagGroups = [
    ['客户阶段', ['待试听', '已购', '新线索']],
    ['购买意向', ['高意向', '低意向', '价格敏感', '明确拒绝']],
    ['会话处理', ['资源异常', '无打扰', '异常会话']],
    ['测试分组', ['测试客户']],
    ['运营管理', ['已沟通', '待跟进']],
    ['学习基础', ['新粉', '试听', '零基础', '有基础', '待评估']],
  ];

  function openWizardTagPicker(key) {
    const [label, property] = wizardTagFields[key];
    const state = wizard.audience;
    const scoped = customers.filter(({account}) => state.accounts.has(account));
    const previous = state.tags.get(key) || new Set();
    const draft = new Set(previous);
    const groups = wizardTagGroups.map(([name, tags]) => ({name, tags}));
    const dialog = $('#wizard-picker');
    let active = groups[0].name;
    let visibleGroups = [];
    dialog.dataset.tagKind = key;
    dialog.innerHTML = `<header class="modal-head"><h2 id="wizard-picker-title">选择${label}</h2>
      <button type="button" class="icon-button" data-picker-cancel aria-label="关闭">${recipientIcon('close')}</button></header>
      <div class="modal-body wizard-picker-body">
        <label class="wizard-picker-search">${recipientIcon('search')}<input id="wizard-picker-search" type="search" placeholder="搜索标签名称或标签组" aria-label="搜索标签名称或标签组"></label>
        <div id="wizard-picker-items" class="wizard-picker-items"></div>
        <div class="wizard-picker-summary"><span id="wizard-picker-count" aria-live="polite"></span>
          <button type="button" class="task-link" id="wizard-picker-clear">清空已选</button></div>
        <div id="wizard-picker-chips" class="wizard-tag-chips"></div>
      </div>
      <footer class="modal-footer"><button type="button" class="button button-secondary button-secondary-filled" data-picker-cancel>取消</button>
        <button type="button" class="button button-primary" id="wizard-picker-confirm">确认选择</button></footer>`;
    const list = $('#wizard-picker-items');
    const search = $('#wizard-picker-search');
    const chips = $('#wizard-picker-chips');
    const clear = $('#wizard-picker-clear');

    function syncSelection() {
      const group = visibleGroups.find(({name}) => name === active);
      const all = $('#wizard-picker-all');
      if (all) {
        const size = group.tags.filter((tag) => draft.has(tag)).length;
        all.checked = size === group.tags.length;
        all.indeterminate = size > 0 && size < group.tags.length;
      }
      list.querySelectorAll('[data-picker-id]').forEach((input) => { input.checked = draft.has(input.value); });
      $('#wizard-picker-count').textContent = `已选 ${draft.size} 个标签`;
      clear.disabled = !draft.size;
      chips.innerHTML = groups.flatMap(({name, tags}) => tags.filter((tag) => draft.has(tag)).map((tag) =>
        `<button type="button" class="wizard-tag-chip" data-draft-remove value="${esc(tag)}" aria-label="移除 ${esc(tag)}">${esc(name)} / ${esc(tag)}${recipientIcon(key === 'includeProject' ? 'blue' : 'green')}</button>`)).join('');
    }

    function renderChoices() {
      const query = search.value.trim().toLowerCase();
      visibleGroups = groups.map(({name, tags}) => ({name,
        tags: name.toLowerCase().includes(query) ? tags : tags.filter((tag) => tag.toLowerCase().includes(query)),
      })).filter(({tags}) => tags.length);
      const group = visibleGroups.find(({name}) => name === active) || visibleGroups[0];
      list.classList.toggle('is-empty', !group);
      if (group) {
        active = group.name;
        const total = scoped.filter((target) => group.tags.includes(target[property])).length;
        list.innerHTML = `<div class="wizard-picker-groups" role="group" aria-label="标签组">${visibleGroups.map(({name, tags}) =>
          `<button type="button" data-picker-group value="${esc(name)}" aria-pressed="${name === active}">${esc(name)}<small>${tags.length}</small></button>`).join('')}</div>
          <div class="wizard-picker-options"><label class="wizard-picker-all"><input type="checkbox" id="wizard-picker-all">
            <span>${query ? '选择本组匹配标签' : '选择' + esc(group.name) + '所有标签'}</span><small>共 ${total}人</small></label>
            ${group.tags.map((tag) => `<label><input type="checkbox" data-picker-id value="${esc(tag)}">
              <span>${esc(tag)}</span><small>${scoped.filter((target) => target[property] === tag).length}人</small></label>`).join('')}</div>`;
      } else {
        list.innerHTML = searchEmpty(query ? '未找到匹配的标签' : '暂无标签', true);
      }
      syncSelection();
    }

    list.onclick = ({target}) => {
      const button = target.closest('[data-picker-group]');
      if (!button) return;
      active = button.value;
      renderChoices();
      $('[data-picker-group][aria-pressed="true"]', list).focus();
    };
    list.onchange = ({target}) => {
      const tags = target.id === 'wizard-picker-all' ? visibleGroups.find(({name}) => name === active).tags : [target.value];
      tags.forEach((tag) => { if (target.checked) draft.add(tag); else draft.delete(tag); });
      syncSelection();
    };
    search.oninput = renderChoices;
    chips.onclick = ({target}) => {
      const button = target.closest('[data-draft-remove]');
      if (!button) return;
      draft.delete(button.value);
      syncSelection();
      (chips.querySelector('button') || search).focus();
    };
    clear.onclick = () => { draft.clear(); syncSelection(); search.focus(); };
    dialog.querySelectorAll('[data-picker-cancel]').forEach((button) => { button.onclick = () => dialog.close(); });
    $('#wizard-picker-confirm').onclick = () => {
      if (previous.size !== draft.size || [...draft].some((tag) => !previous.has(tag))) {
        state.tags.set(key, draft);
        wizardTagSummary(key);
        resetRecipientAdjustments();
      }
      dialog.close();
    };
    renderChoices();
    dialog.showModal();
    search.focus({preventScroll: true});
  }

  function wizardRecipientsMarkup(group) {
    const state = wizard.audience;
    const scope = group ? '' : `<section class="wizard-target-scope"><h3>客户圈定</h3>
      <div class="wizard-condition-grid">
        <label><span>主体<span class="required">*</span></span><select id="target-subject" class="recipient-control" required>
          <option value="">请选择主体</option>${[...wizardSubjects.keys()].map((subject) =>
          `<option ${subject === state.subject ? 'selected' : ''}>${esc(subject)}</option>`).join('')}</select></label>
        <div><span id="target-account-label">企微账号<span class="required">*</span></span><details class="recipient-account-picker"><summary class="recipient-control" aria-labelledby="target-account-label target-account-summary"><span id="target-account-summary"></span></summary><div class="recipient-dropdown" id="target-account" role="group" aria-labelledby="target-account-label"></div></details></div>
        ${wizardTagField('includeProject')}${wizardTagField('includeWecom')}
        <fieldset class="recipient-dates"><legend>企微添加时间段</legend>
          <div id="recipient-range-mount"></div><small id="recipient-date-error" role="alert" hidden>结束日期不能早于开始日期。</small>
        </fieldset>
      </div></section>`;
    return `<fieldset class="wizard-choice-group"><legend>SOP 类型</legend><div class="wizard-choice-grid">
      ${wizardChoice('wizard-type', 'single', '单聊 SOP', '按条件筛选并选择客户。', !group, true)}
      ${wizardChoice('wizard-type', 'group', '群聊 SOP', '从当前项目的群列表选择目标群。', group, true)}
      </div></fieldset><p class="task-hint">SOP 类型沿用所选模板，可返回上一步更改。</p>
      ${scope}<section class="wizard-audience ${group ? '' : 'wizard-recipient-audience'}"><header><h3>${group ? '群聊列表' : '发送名单'}</h3><span id="wizard-target-count" aria-live="polite"></span></header>
      ${group ? `<div class="task-filters"><div class="recipient-control recipient-search group-target-search">${recipientIcon('search')}<input id="target-filter" type="search" maxlength="100" value="${esc(state.query)}" placeholder="搜索群名" aria-label="搜索发送对象"></div>
      <button type="button" class="button button-secondary" data-wizard-action="select">全选当前匹配</button><button type="button" class="button button-secondary" data-wizard-action="clear">清空已选</button>
      </div><div id="wizard-targets"></div>` : `<div class="recipient-candidates">
        <label for="target-filter">候选客户</label>
        <div class="recipient-control recipient-search"><input id="target-filter" type="search" maxlength="100" value="${esc(state.query)}" placeholder="搜索客户姓名" aria-controls="recipient-candidates">${recipientIcon('search')}</div>
        <div id="recipient-candidates" class="recipient-dropdown" hidden></div>
      </div><div class="recipient-final"><div>最终发送名单 <small>仅向此名单发送</small></div>
        <div id="wizard-targets" class="recipient-roster"></div></div>`}</section>`;
  }

  function syncRecipientControls() {
    const state = wizard.audience;
    const account = $('#target-account');
    const picker = account.closest('details');
    if (!state.subject) picker.open = false;
    picker.querySelector('summary').inert = !state.subject;
    $('#target-account-summary').textContent = [...state.accounts].join('、') || '请选择企微账号';
    account.innerHTML = (wizardSubjects.get(state.subject) || []).map((name) =>
      `<label><input type="checkbox" data-recipient-account value="${esc(name)}" ${state.accounts.has(name) ? 'checked' : ''}>${esc(name)}</label>`).join('');
    for (const key of Object.keys(wizardTagFields)) {
      $(`[data-pick-tag="${key}"]`).disabled = !state.accounts.size;
      wizardTagSummary(key);
    }
  }

  let disposeWizardDatePicker, disposeRecipientRangePicker;
  function unmountWizardDatePicker() {
    disposeWizardDatePicker?.();
    disposeWizardDatePicker = undefined;
  }

  function mountWizardDatePicker() {
    disposeWizardDatePicker = window.mountOutreachTriggerDatePicker($('#wizard-date-mount'), {
      initialValue: wizard.schedule,
      popupHost: taskDrawer,
      onChange: (value, invalid) => {
        wizard.schedule = value;
        $('#wizard-error').textContent = invalid ? '请选择未来的北京时间。' : '';
      },
    });
  }

  function isEnabledForManualTask(row) { return Boolean(row?.draft && row.online); }

  function renderWizard() {
    disposeRecipientRangePicker?.();
    disposeRecipientRangePicker = undefined;
    unmountWizardDatePicker();
    const enabled = rows.filter(isEnabledForManualTask);
    const row = enabled.find(({id}) => id === wizard.sop);
    const step = wizard.step;
    let markup;
    if (step === 1) {
      markup = `<fieldset class="wizard-choice-group"><legend>触发方式</legend><div class="wizard-choice-grid">
        ${wizardChoice('wizard-mode', 'immediate', '立即触发', '创建后启动，按原 SOP 规则发送。', wizard.mode === 'immediate')}
        ${wizardChoice('wizard-mode', 'scheduled', '定时触发', '到指定时间启动，按原 SOP 规则发送。', wizard.mode === 'scheduled')}
        </div></fieldset><div id="wizard-date-field" ${wizard.mode === 'scheduled' ? '' : 'hidden'}>
        <label for="wizard-date">触发时间（北京时间）</label><div id="wizard-date-mount"></div></div>`;
    } else if (step === 2) {
      markup = `<h3>选择已有 SOP</h3>
        <label>SOP 模板<select id="wizard-sop" class="creation-select"><option value="">请选择已启用的 SOP</option>${enabled.map((entry) =>
        `<option value="${esc(entry.id)}" ${entry.id === wizard.sop ? 'selected' : ''}>${esc(entry.name)} · ${entry.sopType === 'group' ? '群聊' : '单聊'}</option>`).join('')}</select></label>
        <div id="wizard-rule-preview">${row ? wizardRulePreview(row) : ''}</div>`;
    } else {
      markup = wizardRecipientsMarkup(row.sopType === 'group');
    }
    taskBody.innerHTML = `<ol class="wizard-steps" aria-label="配置步骤">${['触发设置', '选择 SOP', '发送对象'].map((label, index) =>
      `<li ${index + 1 === step ? 'aria-current="step"' : index + 1 < step ? 'class="is-complete"' : ''}><img src="./assets/wizard-step-${index + 1}-${index + 1 === step ? 'active' : 'muted'}.svg" alt="" width="28" height="28">${label}</li>`).join('')}</ol>
      <form id="wizard-form" class="wizard-form" novalidate>${markup}<p id="wizard-error" role="alert"></p></form>`;
    $('#wizard-actions').hidden = false;
    $('.task-footer .task-close').hidden = true;
    $('#wizard-back').textContent = step === 1 ? '取消' : '上一步';
    $('#wizard-next').textContent = step === 3 ? '创建任务' : '下一步';
    $('#wizard-next').disabled = step === 2 && !row;
    if (step === 1 && wizard.mode === 'scheduled') mountWizardDatePicker();
    if (step === 3) {
      if (row.sopType !== 'group') {
        syncRecipientControls();
        const state = wizard.audience;
        disposeRecipientRangePicker = window.mountOutreachRecipientRangePicker($('#recipient-range-mount'), {
          from: state.from, to: state.to, popupHost: taskDrawer,
          arrow: './assets/recipient-arrow.svg', calendar: './assets/recipient-calendar.svg',
          onChange(from, to) {
            state.from = from;
            state.to = to;
            resetRecipientAdjustments();
          },
        });
      }
      renderTargets();
    }
    $('#wizard-form').addEventListener('submit', submitWizard);
    $('#wizard-date-mount')?.parentElement.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target.id === 'wizard-date') event.preventDefault();
    });
    taskBody.scrollTop = 0;
  }

  function wizardTargets(group) {
    const state = wizard.audience;
    const scoped = customers.filter(({account}) => state.accounts.has(account));
    const span = state.from && state.to ? (Date.parse(state.to) - Date.parse(state.from)) / 86400000 : 0;
    const rangeError = span < 0 ? '结束日期不能早于开始日期。' : span > 30 ? '企微添加时间段最多为 30 天。' : '';
    const invalidRange = Boolean(rangeError);
    const matched = invalidRange ? [] : scoped.filter((target) => {
      const date = displayTime(target.added).slice(0, 10);
      return Object.entries(wizardTagFields).every(([key, [, property]]) => {
        const tags = state.tags.get(key);
        return !tags?.size || tags.has(target[property]);
      }) &&
        (!state.from || date >= state.from) && (!state.to || date <= state.to);
    });
    const matchedIds = new Set(matched.map(({id}) => id));
    const final = group ? groups.filter(({id}) => wizard.targets.has(id)) :
      invalidRange ? [] : scoped.filter(({id}) => !state.excluded.has(id) && (matchedIds.has(id) || state.addedTargets.has(id)));
    const source = group ? groups : scoped;
    const visible = source.filter(({name}) => name.toLowerCase().includes(state.query.trim().toLowerCase()));
    return {matched, final, visible, invalidRange, rangeError};
  }

  function renderTargets() {
    const group = rows.find(({id}) => id === wizard.sop).sopType === 'group';
    const {matched, final, visible, invalidRange, rangeError} = wizardTargets(group);
    const selected = new Set(final.map(({id}) => id));
    $('#wizard-next').disabled = !final.length;
    $('#wizard-target-count').textContent = group ? `已选 ${final.length} 个群 / 当前匹配 ${visible.length} 个群` :
      `符合条件 ${matched.length} 人 · 最终发送 ${final.length} 人`;
    if (group) {
      $('#wizard-targets').innerHTML = visible.length ? `<div class="wizard-target-list">${visible.map((target) =>
        `<label><input type="checkbox" data-target="${target.id}" ${selected.has(target.id) ? 'checked' : ''}>
        <span><strong>${esc(target.name)}</strong><small>${target.members} 位成员</small></span></label>`).join('')}</div>`
        : searchEmpty(wizard.audience.query.trim() ? '未找到匹配的群聊' : '暂无群聊记录');
      return;
    }
    $('#recipient-date-error').hidden = !invalidRange;
    $('#recipient-date-error').textContent = rangeError;
    $('#target-added-to')?.setAttribute('aria-invalid', String(invalidRange));
    const row = (target, action) => `<div class="recipient-row"><div>${esc(target.name)}
      <small>${esc(target.account)} · ${displayTime(target.added).slice(0, 10)}</small></div>${action}</div>`;
    $('#wizard-targets').innerHTML = final.length ? final.map((target) => row(target,
      `<button type="button" data-recipient-remove="${target.id}" aria-label="移除 ${esc(target.name)}">${recipientIcon('close')}</button>`)).join('')
      : '<p class="recipient-empty">暂无发送客户</p>';
    const ordered = [...visible.filter(({id}) => selected.has(id)), ...visible.filter(({id}) => !selected.has(id))];
    $('#recipient-candidates').innerHTML = ordered.length ? ordered.map((target) => row(target, selected.has(target.id)
      ? '<span class="recipient-selected">已入选</span>'
      : `<button class="task-link" type="button" data-recipient-add="${target.id}" ${invalidRange ? 'disabled' : ''}>加入</button>`)).join('')
      : wizard.audience.accounts.size
        ? searchEmpty(wizard.audience.query.trim() ? '未找到匹配的客户' : '暂无符合条件的客户', true)
        : '<p class="recipient-empty">请先选择主体和企微账号</p>';
  }

  function submitWizard(event) {
    event.preventDefault();
    const error = $('#wizard-error');
    const triggerAt = wizard.mode === 'scheduled' && wizard.schedule ? Date.parse(wizard.schedule + '+08:00') : null;
    if (wizard.step === 1 && wizard.mode === 'scheduled' && !(triggerAt > Date.now())) {
      error.textContent = '请选择未来的北京时间。';
      $('#wizard-date')?.focus();
      return;
    }
    const row = rows.find((entry) => entry.id === wizard.sop && isEnabledForManualTask(entry));
    if (wizard.step > 1 && !row) {
      error.textContent = '请选择已启用的 SOP。';
      return;
    }
    if (wizard.step < 3) {
      wizard.step++;
      renderWizard();
      $('#wizard-form').querySelector('select, input:not(:disabled)')?.focus();
      return;
    }
    const selection = wizardTargets(row.sopType === 'group');
    if (row.sopType !== 'group' && selection.invalidRange) {
      $('#target-added-to')?.focus();
      return;
    }
    const targets = selection.final;
    if (!targets.length) {
      error.textContent = '请至少选择一个接收对象。';
      return;
    }
    if (wizard.mode === 'scheduled' && !(triggerAt > Date.now())) {
      error.textContent = '定时时间已过，请返回第一步重新选择。';
      return;
    }
    batches.push({id: crypto.randomUUID(), sop: row.id, created: Date.now(), triggerAt, status: triggerAt ? '待执行' : '执行中', targets});
    renderList();
    renderStatistics();
    openTaskDetails(row, 'batches');
    $('.task-close').focus();
    showMessage('单次 SOP 任务已创建');
  }

  function ruleLabel(row, rule) {
    if (row.trigger === 'delay') return '延迟 ' + rule.day + (row.delayUnit === 'second' ? ' 秒' : ' 分钟');
    if (row.trigger === 'weekly') return `第 ${rule.day} 周 · 星期${weekdays[Number(rule.weekday || 1) - 1]} · ${rule.time}`;
    return `第 ${rule.day} 天 · ${rule.time}`;
  }

  function switchView(view) {
    const statistics = view === 'statistics';
    document.querySelectorAll('[data-view]').forEach((button) =>
      button.setAttribute('aria-pressed', button.dataset.view === view));
    $('.outreach-toolbar').hidden = $('.listing').hidden = $('#pagination').hidden = statistics;
    $('#statistics').hidden = !statistics;
    $('#page-title').textContent = statistics ? 'SOP 执行统计' : config.page.title;
    $('.hero > p').hidden = statistics;
    hideSendingPreview();
    if (statistics) renderStatistics();
  }

  const statisticsExpanded = new Set();

  function renderStatistics() {
    hideSendingPreview();
    const query = $('#stats-search').value.trim().toLowerCase();
    $('#stats-audience').textContent = customerCohort.filter((target) => dateMatches(target.added)).length;
    const entries = rows.filter((row) => row.name.toLowerCase().includes(query));
    const headers = ['SOP / 规则', 'SOP 类型', '触达类型', '实际创建次数', '实际完成次数', '执行中', '已暂停', '已终止', '操作'];
    const heading = `<div class="stats-columns">${headers.map((label) => `<span>${label}</span>`).join('')}</div>`;
    $('#stats-results').innerHTML = entries.length ? heading + entries.map((row) => {
      const records = creationRecords(row);
      const sends = sendingRecords(row);
      const rules = [...sendingRules(row, sends).values()];
      const metrics = sopTaskMetrics(records);
      const open = statisticsExpanded.has(row.id);
      return `<article class="stats-entry" data-sop="${esc(row.id)}">
        <header class="stats-entry-head ${open ? 'is-expanded' : ''}">
          <button type="button" class="stats-toggle" aria-expanded="${open}" aria-controls="stats-rules-${esc(row.id)}" data-stats-toggle>
            <img src="./assets/creation-select-chevron.svg" alt=""><strong>${esc(row.name)}</strong></button>
          <span>${row.sopType === 'group' ? '群聊 SOP' : '单聊 SOP'}</span>
          <span>${triggerName(row.trigger)}</span>
          ${metrics.map((value, index) => `<span aria-label="${headers[index + 3]} ${value}">${value}</span>`).join('')}
          <button type="button" class="task-link stats-detail" data-stats-detail="${esc(row.id)}">查看详情</button>
        </header>
        <div class="stats-rules" id="stats-rules-${esc(row.id)}" ${open ? '' : 'hidden'}>${taskTable(headers,
          rules.map((rule) => {
            const matches = sends.filter(({ruleId}) => ruleId === rule.id);
            const [planned, sending, sent, failed, skipped] = sendingCounts(matches);
            const relatedTasks = new Set(matches.map((record) => record.taskId ?? record.target.id)).size;
            return [`<button type="button" class="stats-rule-preview" data-rule-id="${esc(rule.id)}">${esc(sendingRuleName(row, rule))}</button>
              <small>${esc(sendingChannels(row, matches))}</small>`, '', '', `${relatedTasks} <span class="stats-rule-count">关联任务</span>`,
              `${sent}<small>应发 ${planned} · 发送中 ${sending} · 失败 ${failed} · 已跳过 ${skipped}</small>`, '', '', '', ''];
          }), '暂无规则详情')}</div>
      </article>`;
    }).join('') : searchEmpty(query ? '未找到匹配的 SOP' : '暂无 SOP 记录');
    entries.forEach((row) => {
      const card = document.getElementById('stats-rules-' + row.id);
      const rules = sendingRules(row, sendingRecords(row));
      card.querySelectorAll('[data-rule-id]').forEach((button) =>
        bindSendingPreview(button, rules.get(button.dataset.ruleId), document.body));
    });
  }

  document.querySelectorAll('[data-view]').forEach((button) => button.onclick = () => switchView(button.dataset.view));
  $('#stats-from').value = todayInBeijing;
  $('#stats-to').value = displayTime(now).slice(0, 10);
  const statsSearch = $('#stats-search');
  function applyStatisticsSearch() {
    renderStatistics();
  }
  statsSearch.addEventListener('compositionend', applyStatisticsSearch);
  statsSearch.addEventListener('keydown', (event) => {
    if (event.isComposing || !['Enter', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Escape') statsSearch.value = '';
    applyStatisticsSearch();
  });
  $('.statistics-filters').addEventListener('input', (event) => {
    if (event.target === statsSearch) {
      applyStatisticsSearch();
      return;
    }
    $('#stats-from').max = $('#stats-to').value;
    $('#stats-to').min = $('#stats-from').value;
    applyStatisticsSearch();
  });
  $('#stats-results').onclick = (event) => {
    const toggle = event.target.closest('[data-stats-toggle]');
    if (toggle) {
      const card = toggle.closest('.stats-entry');
      const panel = document.getElementById(toggle.getAttribute('aria-controls'));
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', !panel.hidden);
      toggle.closest('.stats-entry-head').classList.toggle('is-expanded', !panel.hidden);
      if (panel.hidden) statisticsExpanded.delete(card.dataset.sop);
      else statisticsExpanded.add(card.dataset.sop);
      hideSendingPreview();
      return;
    }
    const button = event.target.closest('[data-stats-detail]');
    if (button) openTaskDetails(rows.find(({id}) => id === button.dataset.statsDetail), 'sending');
  };
  $('#create-task').onclick = openWizard;
  taskDrawer.querySelectorAll('.task-close').forEach((button) => button.onclick = () => taskDrawer.close());
  taskDrawer.addEventListener('close', () => {
    disposeRecipientRangePicker?.();
    disposeRecipientRangePicker = undefined;
    unmountWizardDatePicker();
    wizard = null;
    hideSendingPreview();
    (taskOrigin?.isConnected ? taskOrigin : $('#create-task')).focus();
  });
  audienceDrawer.querySelectorAll('[data-audience-close]').forEach((button) => {
    button.onclick = () => audienceDrawer.close();
  });
  taskOverlay.onclick = (event) => {
    if (event.target.closest('[data-overlay-close]')) taskOverlay.close();
  };
  taskBody.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.taskTab) {
      taskContext.tab = button.dataset.taskTab;
      renderTaskDetails();
      taskBody.querySelector('[aria-pressed="true"]').focus();
    }
    if (button.dataset.batchAudience) {
      const batch = batches.find(({id}) => id === button.dataset.batchAudience);
      showAudience(taskContext.row, batch.targets, batchStatus(batch), batch);
    }
    if (button.dataset.stop) confirmStop(batches.find(({id}) => id === button.dataset.stop));
  });
  taskBody.addEventListener('input', ({target}) => {
    if (target.id.startsWith('creation-')) renderCreation();
    if (!wizard) return;
    if (target.name === 'wizard-mode') {
      wizard.mode = target.value;
      const scheduled = wizard.mode === 'scheduled';
      $('#wizard-date-field').hidden = !scheduled;
      if (scheduled) mountWizardDatePicker();
      else unmountWizardDatePicker();
      $('#wizard-error').textContent = '';
    }
    if (target.id === 'wizard-sop') {
      const previous = rows.find(({id}) => id === wizard.sop);
      const next = rows.find(({id}) => id === target.value);
      if ((previous?.sopType || 'single') !== (next?.sopType || 'single')) {
        wizard.targets.clear();
        wizard.audience = wizardRecipientState();
      }
      wizard.sop = target.value;
      $('#wizard-next').disabled = !isEnabledForManualTask(next);
      $('#wizard-rule-preview').innerHTML = next ? wizardRulePreview(next) : '';
    }
    if (wizard.step !== 3) return;
    const state = wizard.audience;
    if (target.id === 'target-subject' || target.hasAttribute('data-recipient-account')) {
      if (target.id === 'target-subject') {
        state.subject = target.value;
        state.accounts.clear();
      } else {
        if (target.checked) state.accounts.add(target.value);
        else state.accounts.delete(target.value);
      }
      state.tags.clear();
      state.query = '';
      $('#target-filter').value = '';
      syncRecipientControls();
      if (target.hasAttribute('data-recipient-account')) {
        [...$('#target-account').querySelectorAll('input')].find(({value}) => value === target.value)?.focus();
      }
      resetRecipientAdjustments();
      return;
    }
    if (target.id === 'target-filter') {
      state.query = target.value;
      const candidates = $('#recipient-candidates');
      if (candidates) candidates.hidden = false;
    }
    if (target.dataset.target) {
      const id = target.dataset.target;
      if (target.checked) wizard.targets.add(id);
      else wizard.targets.delete(id);
    }
    const targetId = target.dataset.target;
    renderTargets();
    if (targetId) $(`[data-target="${targetId}"]`)?.focus();
  });

  taskBody.addEventListener('focusin', ({target}) => {
    const candidates = $('#recipient-candidates');
    if (candidates) candidates.hidden = !target.closest('.recipient-candidates');
  });
  taskBody.addEventListener('click', ({target}) => {
    const candidates = $('#recipient-candidates');
    if (candidates && !target.closest('.recipient-candidates')) candidates.hidden = true;
    if (candidates && target.id === 'target-filter') candidates.hidden = false;
  });
  taskBody.addEventListener('keydown', (event) => {
    const candidates = $('#recipient-candidates');
    if (!candidates || !event.target.closest('.recipient-candidates')) return;
    if (event.key === 'Escape' && !candidates.hidden) {
      event.preventDefault();
      $('#target-filter').focus();
      candidates.hidden = true;
    }
    if (event.key === 'Enter' && event.target.id === 'target-filter') event.preventDefault();
  });

  $('#wizard-back').onclick = () => {
    if (wizard.step === 1) taskDrawer.close();
    else { wizard.step--; renderWizard(); $('#wizard-form').querySelector('input, select')?.focus(); }
  };
  taskBody.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || !wizard || wizard.step !== 3) return;
    if (button.dataset.pickTag) openWizardTagPicker(button.dataset.pickTag);
    const state = wizard.audience;
    const add = button.dataset.recipientAdd;
    if (add) {
      state.excluded.delete(add);
      state.addedTargets.add(add);
      $('#target-filter').focus();
      renderTargets();
    }
    const remove = button.dataset.recipientRemove;
    if (remove) {
      state.excluded.add(remove);
      state.addedTargets.delete(remove);
      renderTargets();
      ($('#wizard-targets [data-recipient-remove]') || $('#target-filter')).focus();
    }
    if (button.dataset.removeTag) {
      const key = button.dataset.removeTag;
      wizard.audience.tags.get(key).delete(button.value);
      wizardTagSummary(key);
      $(`[data-pick-tag="${key}"]`).focus();
      resetRecipientAdjustments();
    }
    if (button.dataset.wizardAction === 'select') {
      wizardTargets(true).visible.forEach(({id}) => wizard.targets.add(id));
      renderTargets();
    }
    if (button.dataset.wizardAction === 'clear') {
      wizard.targets.clear();
      renderTargets();
    }
  });

  renderList();
})();
