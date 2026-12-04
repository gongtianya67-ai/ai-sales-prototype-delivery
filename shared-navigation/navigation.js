(() => {
  const nav = document.querySelector('[data-shared-nav]');
  if (!nav) return;

  const base = new URL('../', location.href);
  const groups = [
    ['经营分析', '经营分析', 'analytics', [
      ['dashboard', '数据看板', 'imgFrame'], ['ai-brain', 'AI经营大脑', 'imgFrame1']]],
    ['工作台', '经营工作台', 'img', [
      ['chat', '聚合聊天', 'imgFrame2'], ['tickets', '工单中心', 'imgFrame3'], ['groups', '群管理', 'imgIcon']]],
    ['策略配置', '智能体配置', 'imgVector', [
      ['skills', '销售技能', 'imgFrame4'], ['tags', '智能标签', 'imgFrame5'], ['materials', '资料中心', 'imgFrame6'],
      ['workflow', '工作流搭建', 'imgGroup2082892655'], ['reception', '接待规则', 'imgPixelIcon2'],
      ['batch', '批量调试', 'imgFrame7', 'batch-debug/index.html']]],
    ['运营配置', '运营配置', 'img1', [
      ['outreach', '智能触达', 'imgFrame8', 'scheduled-outreach/smart-outreach-v1.4.html'], ['operations', '智能运营', 'imgPixelNetworkIcon1']]],
    ['项目管理', '项目管理', 'imgGroup2082893002', [
      ['settings', '项目设置', 'imgFrame9'], ['backend', '后台配置', 'imgFrame10'], ['versions', '版本管理', 'imgFrame11']]],
    ['设备管理', '设备管理', 'device', [
      ['wecom', '企微工具设置', 'imgFrame12'], ['risk', '企微账号风控', 'imgPixelShieldCheckIcon1']]],
  ];
  const params = new URLSearchParams(location.search);
  const active = nav.dataset.sharedNav || params.get('feature');
  let expanded = params.get('nav') === 'expanded';
  let currentGroup = null;
  let dismissTimer;

  const iconUrl = (key) => (typeof navIcons === "undefined" ? undefined : navIcons[key]) || new URL('shared-navigation/icons/' + key + '.svg', base).href;
  const icon = (key) => `<img alt="" src="${iconUrl(key)}">`;
  const compactIcon = (key) => key === 'analytics' || key === 'device'
    ? `<span aria-hidden="true" class="shared-nav-${key}"></span>`
    : icon('compact-' + key);
  function itemUrl(id, path) {
    if (nav.hasAttribute('data-review-navigation') && ['batch', 'outreach'].includes(id)) {
      return new URL('index.html#' + id, base).href;
    }
    const url = new URL(path || 'shared-navigation/feature.html', base);
    if (!path) url.searchParams.set('feature', id);
    if (expanded) url.searchParams.set('nav', 'expanded');
    return url.href;
  }
  function links(items) {
    return items.map(([id, label, asset, path]) =>
      `<a href="${itemUrl(id, path)}" ${nav.hasAttribute('data-review-navigation') && ['batch', 'outreach'].includes(id) ? 'target="_top"' : ''} ${id === active ? 'aria-current="page"' : ''}>${icon('wide-' + asset)}<span>${label}</span></a>`).join('');
  }
  function persistLayout() {
    const url = new URL(location.href);
    if (expanded) url.searchParams.set('nav', 'expanded');
    else url.searchParams.delete('nav');
    try { history.replaceState(null, '', url); } catch { /* Local file previews may restrict URL updates. */ }
  }
  function closeFlyout() {
    clearTimeout(dismissTimer);
    if (!currentGroup) return;
    currentGroup.querySelector('button').setAttribute('aria-expanded', 'false');
    currentGroup.querySelector('.shared-nav-flyout').hidden = true;
    currentGroup = null;
  }
  function positionFlyout(group) {
    const panel = group.querySelector('.shared-nav-flyout');
    const {top,right} = group.getBoundingClientRect();
    panel.style.left = right + 6 + 'px';
    panel.style.top = Math.max(8, Math.min(top, innerHeight - panel.offsetHeight - 8)) + 'px';
  }
  function openFlyout(group) {
    clearTimeout(dismissTimer);
    if (currentGroup !== group) closeFlyout();
    currentGroup = group;
    group.querySelector('button').setAttribute('aria-expanded', 'true');
    group.querySelector('.shared-nav-flyout').hidden = false;
    positionFlyout(group);
  }
  function render(focusToggle = false) {
    closeFlyout();
    nav.dataset.expanded = String(expanded);
    nav.innerHTML = `<div class="shared-nav-header">${expanded ? '<strong>猿辅导课包</strong>' : '<span class="shared-nav-mark">猿</span>'}
      <button class="shared-nav-toggle" type="button" aria-expanded="${expanded}" aria-label="${expanded ? '收起导航' : '展开导航'}">${icon(expanded ? 'wide-imgHeaderIcon' : 'compact-imgHeaderIcon')}</button></div>
      <div class="shared-nav-list">${groups.map(([short, label, asset, items], index) => expanded
        ? `<details class="shared-nav-section" open><summary>${label}${icon('wide-imgOutlineChevronDown')}</summary>${links(items)}</details>`
        : `<div class="shared-nav-group"><button type="button" aria-expanded="false" aria-controls="shared-nav-flyout-${index}" class="${items.some(([id]) => id === active) ? 'is-current' : ''}"><span class="shared-nav-icon">${compactIcon(asset)}</span><span>${short}</span></button>
        <div class="shared-nav-flyout" id="shared-nav-flyout-${index}" hidden>${links(items)}</div></div>`).join('')}</div>`;
    const toggle = nav.querySelector('.shared-nav-toggle');
    toggle.onclick = () => { expanded = !expanded; persistLayout(); render(true); };
    if (focusToggle) toggle.focus();
    nav.querySelectorAll('.shared-nav-group').forEach((group) => {
      const button = group.querySelector('button');
      group.onpointerenter = () => openFlyout(group);
      group.onpointerleave = () => {
        if (group.contains(document.activeElement)) return;
        dismissTimer = setTimeout(closeFlyout, 160);
      };
      group.onfocusin = () => openFlyout(group);
      group.onfocusout = (event) => {
        if (!group.contains(event.relatedTarget) && !group.matches(':hover')) closeFlyout();
      };
      button.onclick = () => openFlyout(group);
      group.onkeydown = (event) => {
        if (event.key === 'ArrowDown' && event.target === button) {
          event.preventDefault();
          openFlyout(group);
          group.querySelector('a').focus();
        }
        if (event.key === 'Escape' && currentGroup === group) {
          event.stopPropagation();
          button.focus();
          closeFlyout();
        }
      };
    });
  }

  document.addEventListener('pointerdown', (event) => {
    if (!currentGroup?.contains(event.target)) closeFlyout();
  });
  window.addEventListener('resize', () => { if (currentGroup) positionFlyout(currentGroup); });
  nav.addEventListener('scroll', () => { if (currentGroup) positionFlyout(currentGroup); }, true);
  const placeholder = document.querySelector('[data-feature-placeholder]');
  if (placeholder) {
    const group = groups.find(([, , ,items]) => items.some(([id]) => id === active));
    const item = group?.[3].find(([id]) => id === active);
    const title = item?.[1] || '功能';
    placeholder.querySelector('h1').textContent = title;
    placeholder.querySelector('[data-feature-breadcrumb]').textContent = group ? '项目后台 / ' + group[1] + ' / ' + title : '项目后台';
    document.title = title + ' · AI 销售';
  }
  render();
})();
