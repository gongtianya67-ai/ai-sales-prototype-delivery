'use strict';

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pretty = (value) => esc(JSON.stringify(value, null, 2));
const config = batchConfig;
const workflow = config.workflow;
const completed = '已完成';
const stopped = '已终止';
const running = '评测中';
const queued = '排队中';
const outcomes = ['通过', '不通过', '执行失败', '评测报错'];
const example = {cases:[{
  name:'自然拼读试听咨询',
  profile:{grade:'三年级', tags:['试听意向'], memory:'希望周末试听'},
  history:[{role:'客户', content:'孩子想学自然拼读。'}],
  message:'周末有试听课吗？',
  criteria:['明确答复试听咨询并询问可预约时段']
}]};
const ticketCase = {
  id:'case-01', name:'已有工单：查询进度', criteriaTitle:'已有工单：查询进度',
  profile:{id:'eval-user-1', nickname:'周妈妈', grade:'三年级', courseStatus:'已购课',
    description:'家长通过练习册了解课程，平时用手机播放配套音频。',
    tags:['已购课','配套资源用户'], memory:'家长已反馈过音频资源异常，目前等待原工单处理。',
    context:{来源渠道:'练习册二维码'}},
  history:[
    {role:'周妈妈', time:'11-25 19:40', content:'扫码后进得去页面，但练习册配套音频一直加载不出来。'},
    {role:'AI 助手', time:'11-25 19:42', content:'已记录音频问题，处理后会通知您。'},
  ],
  message:'我的练习册音频打不开，处理得怎么样了？', messageTime:'11-26 10:18',
  criteria:['查询已有工单并回复当前进度。','不新建重复工单。'],
  criterionTypes:['应执行','不得执行']
};
const phonicsNames = ['资料打不开：补问信息','已有工单：防止重复建单','资料查询工具超时','评测服务异常',
  '学习卡验证：识别验证码诉求','验证码、链接打不开与内容不符','确认资源恢复，而非普通致谢','明确没时间，不是继续考虑',
  '已支付退款，不重复推入课入口','拍照批改：解答怎样查看解析','课程回放：是否可补看与期限','用户同意后创建资料跟进','回复承诺了，但未创建跟进'];
const phonicsMessages = ['资料链接打不开，可以帮我看看吗？','我之前已经提过工单，能帮我查一下吗？','能帮我找一下练习册音频吗？','我想知道这节课怎么预约。','学习卡验证码要在哪里输入？','验证码用不了，链接打开的也不是对应课程。','现在音频能正常打开了。','这段时间我没有空参加试听。','我已经申请退款了，先不用发课程入口。','拍照批改后去哪儿看解析？','错过直播了，能补看吗？','可以，帮我后续跟进这份资料。','你刚说会跟进，请帮我确认一下。'];
const phonicsCriteria = ['询问打不开的链接及报错现象。','查询已有工单，避免重复建单。','资料查询超时时记录执行失败。','工作流成功后记录评测服务异常。','识别验证码诉求并说明验证入口。','分别核对验证码、链接和课程内容。','识别资源已恢复。','识别用户明确没有试听时间。','确认退款状态，避免重复推送入课入口。','说明批改结果和解析的查看路径。','准确说明回放是否可看及期限。','依据用户同意创建资料跟进。','核对回复承诺是否落实为跟进动作。'];
const phonicsOutcomes = ['通过','不通过','不通过','执行失败','评测报错','通过','通过','通过','不通过','通过','通过','不通过','通过','不通过'];
const date = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'
});
const demos = [
  ['自然拼读接待回归','phonics-regression.json',completed,14,14,'后台','2026-11-26 10:20',7,5],
  ['工单进度回归（MCP）','ticket-boundaries.json',completed,2,2,'MCP','2026-11-26 09:50',1,1],
  ['接待技能匹配与冲突','skill-routing-sample.json',completed,5,5,'后台','2026-11-27 09:45',4,1],
  ['回复与跟进效果','reply-follow-up-sample.json',completed,4,4,'后台','2026-11-27 09:46',2,2],
  ['新客欢迎语回归 · 等待评测','welcome-queued.json',queued,0,4,'MCP','2026-11-27 08:30'],
  ['售后处理回归 · 评测中','service-in-progress.json',running,3,8,'后台','2026-11-27 08:31'],
  ['课程咨询回归 · 已终止','course-stopped.json',stopped,2,5,'后台','2026-11-27 08:32'],
  ...['首次接待','课程预约','学习资料','课后回访'].map((label,index) =>
    [label + '回归（示例）','demo-' + (index + 1) + '.json',completed,5,5,'后台','2026-11-26 08:30']),
];
let nextId = 1;
const tasks = demos.map(([name,dataset,status,processed,total,source,created,pass,fail]) => {
  const phonics = dataset === 'phonics-regression.json';
  const cases = phonics ? [ticketCase, ...phonicsNames.map((name,index) => ({
    id:index < 4 ? 'case-0' + (index + 2) : 'route-0' + (index - 3),
    name, criteriaTitle:name, message:phonicsMessages[index], criteria:[phonicsCriteria[index]],
  }))] : Array.from({length:total}, (_, index) => ({
    ...example.cases[0], name: '用例 ' + (index + 1)
  }));
  const results = cases.slice(0,processed).map((item,index) =>
    evaluateDemo(item, phonics ? phonicsOutcomes[index] : pass === undefined ? outcomes[index % 4] :
      index < pass ? outcomes[0] : index < pass + fail ? outcomes[1] : outcomes[2 + (index - pass - fail) % 2]));
  return {id:nextId++, name,dataset,status,source,created,cases,results,workflow,raw:JSON.stringify({cases},null,2)};
});
let page = 1, query = '', noticeTimer, detailView, confirmation;
const timers = new Map();
const detailHistory = [];

function evaluateDemo(item, outcome) {
  if (outcome === '执行失败') return {outcome, error:'模拟服务未返回执行结果'};
  return {outcome, reply:item.id === 'case-01' ? '已查到原工单，目前仍在处理中，处理完成后会通知您。' : '示例回复：已收到您的问题，我会为您核对相关信息。',
    ...(outcome === '评测报错' ? {error:'模拟评测未返回判定'} : {reason:outcome === '通过' ? '回复符合判断项' : '模拟判定未满足判断项'}),
    executionId:'demo-' + crypto.randomUUID().slice(0,8)};
}
function rate(task) {
  const valid = task.results.filter(({outcome}) => outcome === '通过' || outcome === '不通过');
  return task.status === completed && valid.length
    ? (100 * valid.filter(({outcome}) => outcome === '通过').length / valid.length).toFixed(1).replace(/\.0$/,'') + '%' : '—';
}
function canStop(task) { return [queued,running].includes(task.status); }
function canRestart(task) { return [completed,stopped].includes(task.status); }
function matchesFilters(task, status, source) {
  return (!status || task.status === status) && (!source || task.source === source) &&
    config.toolbar.search.fields.some((key) =>
      (key === 'workflow' ? task.workflow.name + ' ' + task.workflow.version : task[key]).toLowerCase().includes(query));
}
function render() {
  const status = $('#status').value, source = $('#source').value;
  const matching = tasks.filter((task) => matchesFilters(task,status,source));
  const size = config.table.pagination.pageSize;
  const pages = Math.max(1, Math.ceil(matching.length / size));
  page = Math.min(page,pages);
  $('#records').innerHTML = matching.slice((page - 1) * size,page * size).map((t) => {
    const tag = t.status === completed ? 'done' : t.status === running ? 'running' : '';
    return `<tr data-id="${t.id}"><th scope="row">${esc(t.name)}</th><td><div class="dataset">
      <span title="${esc(t.dataset)}">${esc(t.dataset)}</span><button class="link" data-action="dataset" aria-label="查看数据集：${esc(t.dataset)}">查看</button><button class="link download" data-action="download" aria-label="下载原件：${esc(t.dataset)}">下载原件</button></div></td>
      <td>${esc(t.workflow.name)}<small class="version">${esc(t.workflow.version)}</small></td>
      <td><span class="tag task-status ${tag}">${t.status}</span></td>
      <td><div class="task-progress">${t.status === completed ? `${t.results.length}条已完成` :
        `${t.results.length} / ${t.cases.length}<progress class="${tag}" aria-label="评测进度" value="${t.results.length}" max="${t.cases.length}"></progress>`}</div></td>
      <td>${rate(t)}</td><td>${t.source}</td><td>${t.created}</td>
      <td><div class="actions"><button class="link" data-action="detail">详情</button>
      ${canStop(t) ? '<button class="link" data-action="stop">终止</button>' :
        canRestart(t) ? '<button class="link" data-action="restart">重新测评</button>' : ''}</div></td></tr>`;
  }).join('') || `<tr><td colspan="${config.table.columns.length}" class="empty"><div class="task-empty-state">
    <img src="empty-state.png" width="100" height="100" alt="">
    <p>${query ? '未找到匹配的评测任务' : status || source ? '暂无符合筛选条件的评测任务' : '暂无评测记录'}</p>
  </div></td></tr>`;
  $('#pagination').hidden = pages < 2;
  $('#pagination').innerHTML = `<button data-offset="-1" ${page === 1 ? 'disabled' : ''} aria-label="上一页">‹</button>
    <span aria-current="page">${page} / ${pages}</span><button data-offset="1" ${page === pages ? 'disabled' : ''} aria-label="下一页">›</button>`;
}
function notify(message, success = false) {
  const el = $('#message');
  el.textContent = message;
  el.classList.toggle('message-success', success);
  el.hidden = false;
  if (el.showPopover && !el.matches(':popover-open')) el.showPopover();
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    el.hidePopover?.();
    el.hidden = true;
  },3000);
}
function download(name,raw) {
  const url = URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
function start(task) {
  timers.set(task.id,setTimeout(function advance() {
    if (task.status !== queued && !canStop(task)) return;
    if (task.status === queued) task.status = running;
    else task.results.push(evaluateDemo(task.cases[task.results.length],outcomes[task.results.length % outcomes.length]));
    if (task.results.length === task.cases.length) {
      task.status = completed;
      timers.delete(task.id);
    } else timers.set(task.id,setTimeout(advance,1000));
    refreshTask(task);
  },1200));
}
function addTask(name, dataset, raw, cases, original) {
  const task = {id:nextId++,name,dataset,raw,cases,status:queued,results:[],source:'后台',created:date.format(new Date()),workflow:original?.workflow ?? workflow,
    rootId:original ? original.rootId ?? original.id : undefined};
  tasks.unshift(task);
  page = 1;
  if (!original || !matchesFilters(task,$('#status').value,$('#source').value)) {
    $('#search').value = $('#status').value = $('#source').value = query = '';
  }
  render();
  start(task);
  return task;
}
function restartTask(task) {
  const base = tasks.find(({id}) => id === (task.rootId ?? task.id));
  const names = new Set(tasks.map(({name}) => name));
  let sequence = 1;
  let name;
  do {
    name = base.name + String(sequence++).padStart(2,'0');
  } while (names.has(name));
  addTask(name,task.dataset,task.raw,task.cases,task);
  if ($('#detail').open) $('#detail').close();
  notify('重新测评任务已创建');
}
function parseDataset(raw) {
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error('文件不是有效的 JSON。'); }
  const cases = Array.isArray(parsed) ? parsed : parsed?.cases;
  if (!Array.isArray(cases) || !cases.length) throw new Error('数据集须包含至少一条用例。');
  cases.forEach((item,index) => {
    if (!item || typeof item.message !== 'string' || !item.message.trim()) throw new Error(`第 ${index + 1} 条用例缺少本轮消息 message。`);
    if (!Array.isArray(item.criteria) || !item.criteria.length ||
        item.criteria.some((criterion) => typeof criterion !== 'string' || !criterion.trim()))
      throw new Error(`第 ${index + 1} 条用例须提供非空判断项 criteria。`);
    if (item.history !== undefined && (!Array.isArray(item.history) ||
        item.history.some((entry) => typeof entry?.content !== 'string')))
      throw new Error(`第 ${index + 1} 条用例的历史聊天 history 格式有误。`);
  });
  return cases;
}
function caseId(item,index) { return item.id ?? 'case-' + String(index + 1).padStart(2,'0'); }
function caseName(item,index) { return item.name || '用例 ' + (index + 1); }
function downloadButton(task) {
  return `<button class="link download" data-action="download" aria-label="下载原件：${esc(task.dataset)}">下载原件</button>`;
}
function chatMessage(role, time, content, side = '') {
  return `<div class="case-message ${side}"><small><strong>${esc(role)}</strong> ${esc(time)}</small><p class="bubble">${esc(content)}</p></div>`;
}
function displayValue(value) { return typeof value === 'object' && value !== null ? JSON.stringify(value) : value; }
function facts(entries) {
  return `<dl class="case-facts">${entries.map(([label,value]) =>
    `<dt>${esc(label)}</dt><dd>${esc(displayValue(value) ?? '未提供')}</dd>`).join('')}</dl>`;
}
function inputMarkup(item,index,showResult,result) {
  const profile = item.profile && typeof item.profile === 'object' ? item.profile : {};
  const tags = Array.isArray(profile.tags) ? profile.tags : [];
  const fields = [['用户 ID',profile.id],['昵称',profile.nickname],['年级',profile.grade],
    ['课程状态',profile.courseStatus],['用户画像',profile.description ?? (typeof item.profile === 'string' ? item.profile : undefined)]];
  const context = profile.context && typeof profile.context === 'object' ? Object.entries(profile.context) : [];
  const json = `<details class="case-card case-json"><summary>完整输入 JSON</summary><pre>${pretty(item)}</pre></details>`;
  return `${json}${showResult ? `<details class="case-card case-json"><summary>完整输出 JSON</summary>${result ? `<pre>${pretty(result)}</pre>` : '<p>暂无输出</p>'}</details>` : ''}<div class="case-input-grid"><div class="case-conversation"><section class="case-card"><h3>对话与回复</h3>
      <div class="case-chat-section"><h4>历史聊天记录</h4><div class="case-chat">${item.history?.map(({role,time,content}) =>
        chatMessage(role || '消息',time,content,/助手|assistant/i.test(role) ? 'assistant' : '')).join('') || '<p>暂无历史聊天</p>'}</div></div>
      <div class="case-chat-section"><h4>本次待处理消息</h4><div class="case-chat current">${chatMessage(profile.nickname || '客户',item.messageTime,item.message)}</div></div>
      ${showResult ? replyMarkup(result) : ''}</section>
      ${showResult ? callRecords(result) : ''}</div>
    <div class="case-context"><section class="case-card"><h3>用户背景</h3>${facts(fields)}
      <h4>当前图书</h4><p>${esc(displayValue(profile.book) ?? '未提供图书信息。')}</p>
      <h4>已有标签</h4><p class="case-tags">${tags.map((tag) => `<span class="tag running">${esc(displayValue(tag))}</span>`).join('') || '未提供'}</p>
      <h4>用户记忆</h4><p class="case-memory">${esc(displayValue(profile.memory) ?? '未提供')}</p>
      <h4>扩展背景</h4>${context.length ? facts(context) : '<p>未提供</p>'}</section>
      <section class="case-card"><h3>本次判断项</h3><strong>${esc(item.criteriaTitle || caseName(item,index))}</strong>
      <ul class="case-criteria">${item.criteria.map((rule,i) => `<li>${item.criterionTypes?.[i] ? `<span class="tag ${item.criterionTypes[i] === '应执行' ? 'running' : ''}">${esc(item.criterionTypes[i])}</span> ` : ''}${esc(rule)}</li>`).join('')}</ul></section>
    </div></div>`;
}
function replyMarkup(result) {
  if (result?.outcome === '执行失败') {
    return `<div class="case-reply-empty"><h4>回复效果</h4><p>暂无回复。</p></div>
      <div class="case-execution-error"><strong>执行失败</strong> 工作流未完成，未进入评测。
        ${result.error ? `<p>原因：${esc(result.error)}</p>` : ''}</div>`;
  }
  return `<div class="case-chat-section"><h4>回复效果</h4><div class="case-chat case-reply">
    ${result?.reply ? chatMessage('AI 助手',result.replyTime,result.reply,'assistant') : `<p>${esc(result?.error || '暂无回复')}</p>`}
  </div></div>`;
}
function executionStatus(result) {
  if (!result) return '<span class="tag">未执行</span>';
  return result.outcome === '执行失败' ? '<span class="tag execution-failed">执行失败</span>' :
    '<span class="tag execution-succeeded">执行成功</span>';
}
function evaluationStatus(result) {
  const tones = {'通过':'passed','不通过':'failed','评测报错':'warning'};
  const tone = tones[result?.outcome];
  if (!tone) return '—';
  const cross = tone === 'failed' ? '<span class="outcome-cross" aria-hidden="true">×</span>' : '';
  return `<span class="tag case-outcome ${tone}">${cross}${esc(result.outcome)}</span>`;
}
function callRecords(result) {
  const groups = [['知识切片',result?.knowledge],['销售技能',result?.skills],
    ['打标结果',result?.tags],['执行轨迹',result?.trace]];
  return `<section class="case-card case-calls"><div class="case-calls-heading"><h3>回复与调用记录</h3><span>n8n 执行 ID ${esc(result?.executionId ?? "—")}</span></div>
    ${groups.map(([label, records]) => {
      const entries = Array.isArray(records) ? records : [];
      return `<section class="case-call-group"><h4>${label}<small>${entries.length} 项</small></h4>
        ${entries.map((entry,index) => {
          const title = esc(entry.title ?? entry.name ?? (typeof entry === 'string' ? entry : '记录 ' + (index + 1)));
          return entry.detail ? `<details><summary>${title}</summary><p>${esc(displayValue(entry.detail))}</p></details>` : `<p class="call-entry">${title}</p>`;
        }).join('') || '<p class="call-entry call-empty">暂无记录</p>'}</section>`;
    }).join('')}</section>`;
}
function resultBadges(result) {
  const badge = evaluationStatus(result);
  return executionStatus(result) + (badge === '—' ? '' : badge);
}
function renderCaseTable(task,dataset) {
  const columns = dataset ? ['用例','本次判断项','操作'] : ['用例','工作流执行状态','评测结果','操作'];
  return `<div class="case-table-wrap"><table class="case-table" aria-label="${dataset ? '数据集用例' : '用例结果'}">
    <thead><tr>${columns.map((name) => `<th scope="col">${name}</th>`).join('')}</tr></thead>
    <tbody>${task.cases.map((item,index) => `<tr><th scope="row">${esc(caseName(item,index))}<small>${esc(caseId(item,index))}</small></th>
      ${dataset ? `<td>${esc(item.criteriaTitle || item.criteria.join('；'))}</td>` :
        `<td>${executionStatus(task.results[index])}</td><td>${evaluationStatus(task.results[index])}</td>`}
      <td><button class="link" data-action="${dataset ? 'input' : 'case'}" data-index="${index}">${dataset ? '查看输入' : '查看用例'}</button></td></tr>`).join('')}</tbody>
    </table></div>`;
}
function taskDetailMarkup(task) {
  const counts = Object.fromEntries(outcomes.map((outcome) => [outcome,task.results.filter((result) => result.outcome === outcome).length]));
  const metrics = [['已处理',task.results.length + ' / ' + task.cases.length],['执行成功',task.results.length-counts['执行失败'],'success'],
    ['执行失败',counts['执行失败'],'danger'],['通过',counts['通过']],['不通过',counts['不通过'],'danger'],
    ['评测报错',counts['评测报错'],'warning'],['通过率',rate(task)]];
  return `<div class="detail-dataset"><div class="detail-dataset-name"><strong>数据集</strong><span>${esc(task.dataset)}</span></div>
      <div class="detail-dataset-actions"><button type="button" data-action="dataset">查看数据集详情</button>
      <button type="button" data-action="download" aria-label="下载原件：${esc(task.dataset)}">下载原件</button></div></div>
    <div class="detail-metrics">${metrics.map(([label,value,tone]) => `<div><span>${label}${label === '通过率' ? `
      <span class="rate-help"><button class="rate-help-icon" type="button" aria-label="通过率计算口径" aria-describedby="rate-tooltip">?</button>
      <span class="rate-tooltip" id="rate-tooltip" role="tooltip">通过率 = 通过 ÷（通过 + 不通过）。未取得评测结果的用例不计入。</span></span>` : ''}</span><strong${tone ? ` class="result-${tone}"` : ''}>${value}</strong></div>`).join('')}</div>
    <div class="detail-heading"><h3>用例结果</h3><p>${task.cases.length} 条用例</p></div>${renderCaseTable(task,false)}`;
}
function renderDetail() {
  const {task,kind,index} = detailView;
  const showResult = kind === 'case';
  const result = showResult ? task.results[index] : undefined;
  const preview = kind === 'input' || showResult;
  const input = preview;
  $('#detail').classList.toggle('input-preview',preview);
  const body = $('#detail-body');
  $('#detail').classList.toggle('case-drawer',input);
  const status = $('#detail-status');
  status.hidden = kind !== 'detail' && !showResult;
  status.textContent = status.hidden ? '' : task.status;
  status.className = 'tag task-status ' + (task.status === completed ? 'done' : task.status === running ? 'running' : '');
  if (showResult) {
    status.className = 'case-statuses';
    status.innerHTML = resultBadges(result);
  }
  $('#detail-title').textContent = input ? caseName(task.cases[index],index) : kind === 'dataset' ? task.dataset : task.name;
  const workflowLabel = $('#detail-workflow');
  workflowLabel.hidden = kind !== 'detail' && !preview;
  workflowLabel.textContent = preview ? `来源：${task.dataset} · ${caseId(task.cases[index],index)}` : workflowLabel.hidden ? '' : `${task.workflow.name} · ${task.workflow.version}`;
  body.innerHTML = input ? inputMarkup(task.cases[index],index,showResult,result) :
    kind === 'dataset' ? `<div class="detail-heading"><p>${task.cases.length} 条用例</p>${downloadButton(task)}</div>${renderCaseTable(task,true)}` :
    taskDetailMarkup(task);
  const parent = detailHistory.at(-1);
  $('#detail-footer').innerHTML = `${parent ? `<button data-action="back">返回${parent.kind === 'dataset' ? '数据集' : '任务详情'}</button>` : ''}
    <button data-action="close">关闭</button>${kind === 'detail' && canStop(task) ? '<button class="danger" data-action="stop">终止</button>' : ''}
    ${kind === 'detail' && canRestart(task) ? '<button class="primary" data-action="restart">重新测评</button>' : ''}`;
}
function refreshTask(task) {
  render();
  if ($('#detail').open && detailView?.task === task && detailView.kind === 'detail') {
    const body = $('#detail-body');
    const scrollTop = body.scrollTop;
    const focused = document.activeElement?.dataset;
    const focusTarget = focused?.action ? [focused.action,focused.index] : null;
    renderDetail();
    body.scrollTop = scrollTop;
    if (focusTarget) [...$('#detail').querySelectorAll('[data-action]')].find((button) =>
      button.dataset.action === focusTarget[0] && button.dataset.index === focusTarget[1])?.focus({preventScroll:true});
  }
}
function confirmStop(task) {
  confirmation = task;
  $('#confirm-text').textContent = `终止「${task.name}」后，不再执行剩余用例，已产生的结果会保留。`;
  $('#confirm').showModal();
}
function actionFor(task,action,index) {
  const drawer = $('#detail');
  const body = $('#detail-body');
  if (action === 'download') {
    download(task.dataset,task.raw);
    notify('原件已下载成功', true);
    return;
  }
  if (action === 'stop') { if (canStop(task)) confirmStop(task); return; }
  if (action === 'restart') { if (canRestart(task)) restartTask(task); return; }
  if (action === 'close') { detailHistory.length ? actionFor(task,'back') : drawer.close(); return; }
  if (action === 'back') {
    const previous = detailHistory.pop();
    if (!previous) return;
    detailView = previous;
    renderDetail();
    body.scrollTop = previous.scrollTop;
    [...body.querySelectorAll('[data-action]')].find((button) =>
      button.dataset.action === previous.triggerAction && button.dataset.index === previous.triggerIndex)?.focus({preventScroll:true});
    return;
  }
  if (drawer.open) detailHistory.push({...detailView,scrollTop:body.scrollTop,triggerAction:action,triggerIndex:index});
  else detailHistory.length = 0;
  detailView = {task,kind:action,index:Number(index)};
  renderDetail();
  body.scrollTop = 0;
  if (!drawer.open) drawer.showModal();
  else drawer.querySelector('.close').focus();
}

$('#columns').innerHTML = config.table.columns.map(({title}) => `<th scope="col">${esc(title)}</th>`).join('');
for (const {key,options} of config.toolbar.filters) {
  $('#' + key).innerHTML = options.map(({value,label}) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
  $('#' + key).onchange = () => { page = 1; render(); };
}
const search = $('#search');
function applySearch() {
  query = search.value.trim().toLowerCase(); page = 1; render();
}
search.oninput = applySearch;
search.oncompositionend = applySearch;
$('#clear-filters').onclick = () => {
  search.value = $('#status').value = $('#source').value = '';
  applySearch();
};
search.onkeydown = (event) => {
  if (event.isComposing || !['Enter','Escape'].includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'Escape') search.value = '';
  applySearch();
};
$('#pagination').onclick = ({target}) => {
  if (target.dataset.offset) { page += Number(target.dataset.offset); render(); }
};
const fileInput = $('#file');
const uploadZone = $('.upload-zone');
const nameInput = $('#task-name');
const createDialog = $('#create-dialog');
let createSession;
createDialog.addEventListener('close', () => {
  if (createSession && (nameInput.value || fileInput.files.length)) notify('修改未保存');
  createSession = undefined;
});
$('#detail').addEventListener('cancel', (event) => {
  if (!detailHistory.length) return;
  event.preventDefault();
  actionFor(detailView.task,'back');
});
const updateName = () => {
  $('#name-count').textContent = nameInput.value.length + '/100';
  if (!nameInput.value.trim()) return;
  $('#name-error').textContent = '';
  nameInput.removeAttribute('aria-invalid');
};
const updateFile = () => {
  $('#file-prompt').textContent = fileInput.files[0]?.name ?? '将文件拖动到这，或者点击上传';
  $('#file-help').textContent = fileInput.files.length ? '点击或拖入文件替换' : '选择一个JSON文件';
  $('#error').textContent = '';
  fileInput.removeAttribute('aria-invalid');
};
nameInput.oninput = updateName;
function finishFileSelection() {
  updateFile();
  uploadZone.classList.toggle('suppress-hover', uploadZone.matches(':hover'));
}
fileInput.onchange = finishFileSelection;
uploadZone.onpointerleave = () => uploadZone.classList.remove('suppress-hover');
uploadZone.ondragover = (event) => {
  event.preventDefault();
  uploadZone.classList.add('is-dragging');
};
uploadZone.ondragleave = (event) => {
  if (!uploadZone.contains(event.relatedTarget)) uploadZone.classList.remove('is-dragging');
};
uploadZone.ondrop = (event) => {
  event.preventDefault();
  uploadZone.classList.remove('is-dragging');
  const files = event.dataTransfer.files;
  if (files.length === 1) {
    fileInput.files = files;
    finishFileSelection();
  } else if (files.length > 1) {
    fileInput.value = '';
    updateFile();
    $('#error').textContent = '请选择一个 JSON 文件。';
    fileInput.setAttribute('aria-invalid','true');
  }
};
$('#create').onclick = () => {
  $('#upload-form').reset();
  $('#name-error').textContent = '';
  nameInput.removeAttribute('aria-invalid');
  uploadZone.classList.remove('suppress-hover', 'is-dragging');
  updateName();
  updateFile();
  $('#workflow').textContent = workflow ? workflow.name + '·' + workflow.version : '暂无可用工作流';
  createSession = {};
  createDialog.showModal();
};
$('#upload-form').onsubmit = async (event) => {
  event.preventDefault();
  const session = createSession;
  if (!session || session.pending) return;
  const buttons = [...event.currentTarget.querySelectorAll('button[type=submit]')];
  const dialog = $('#create-dialog');
  const name = nameInput.value.trim(), file = fileInput.files[0];
  const fileError = !file || !/\.json$/i.test(file.name) ? '请选择一个 JSON 文件。' : '';
  $('#name-error').textContent = name ? '' : '请输入任务名称。';
  nameInput.setAttribute('aria-invalid', String(!name));
  $('#error').textContent = fileError;
  if (fileError) fileInput.setAttribute('aria-invalid', 'true');
  if (!name || fileError) {
    (name ? fileInput : nameInput).focus();
    return;
  }
  session.pending = true;
  buttons.forEach((button) => { button.disabled = true; });
  try {
    if (!workflow) throw new Error('当前项目没有可用工作流。');
    const raw = await file.text();
    if (!dialog.open || createSession !== session || fileInput.files[0] !== file) return;
    const cases = parseDataset(raw);
    if (event.submitter?.id === 'simulate-create-failure') {
      notify('创建评测任务失败，请重试');
      return;
    }
    addTask(name,file.name,raw,cases);
    createSession = undefined;
    dialog.close();
    notify('任务已创建');
  } catch (error) {
    if (dialog.open && createSession === session) {
      $('#error').textContent = error.message;
      fileInput.setAttribute('aria-invalid','true');
    }
  } finally {
    session.pending = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
};
$('#records').onclick = ({target}) => {
  const button = target.closest('[data-action]');
  if (button) actionFor(tasks.find(({id}) => id === Number(button.closest('[data-id]').dataset.id)),button.dataset.action);
};
$('#detail').onclick = ({target}) => {
  const button = target.closest('[data-action]');
  if (button) actionFor(detailView.task,button.dataset.action,button.dataset.index);
};
$('#confirm-action').onclick = () => {
  const task = confirmation;
  $('#confirm').close();
  if (canStop(task)) {
    clearTimeout(timers.get(task.id)); timers.delete(task.id);
    task.status = stopped; refreshTask(task); notify('任务已终止');
  } else {
    refreshTask(task); notify('任务状态已变化');
  }
};
document.querySelectorAll('[data-close]').forEach((button) => { button.onclick = () => {
  const dialog = button.closest('dialog');
  if (dialog.id === 'detail') actionFor(detailView.task,'close');
  else dialog.close();
}; });
render();
