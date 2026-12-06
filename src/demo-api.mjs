import { makeSeed } from './demo-seed.mjs';
const opts = (pairs) => pairs.map(([value, label]) => ({ value, label }));
export const catalog = {
  woo: true, cf7: true,
  forms: opts([['1', 'Contact form'], ['2', 'Newsletter subscription']]),
  roles: opts([['customer', 'Customer'], ['subscriber', 'Subscriber'], ['editor', 'Editor'], ['administrator', 'Administrator']]),
  statuses: opts([['pending', 'Pending payment'], ['processing', 'Processing'], ['on-hold', 'On hold'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['refunded', 'Refunded'], ['failed', 'Failed']]),
};
let flows, logs, jobs, campaigns, templates, next, tick, manual, runs;
const now = () => Math.floor(Date.now() / 1000);
const clone = (x) => structuredClone(x);
const context = { email: 'anna@example.invalid', name: 'Anna', user_id: 42, order_id: 12345, total: 3500, status: 'completed', role: 'customer', form_id: '1', 'your-name': 'Anna', 'your-email': 'anna@example.invalid', 'your-message': 'I want to try the demo' };
export function reset() {
  flows = new Map([[1, makeSeed()]]);
  runs = new Map(); logs = []; jobs = []; campaigns = new Map(); templates = []; next = 1; tick = now(); manual = 0;
  return clone(flows.get(1));
}
reset();
function log(id, detail, job) {
  logs.unshift({ id: ++next, ts: job?.clock ?? tick, flow_id: id, order_id: job?.context.order_id || 0, job_id: job?.id || 0, detail });
  if (logs.length > 300) logs.length = 300;
}
export function formatDelay(minutes) {
  const m = Number(minutes);
  return m > 0 && m % 1440 === 0 && m !== 1440 ? `${m / 1440} d` : m > 0 && m % 60 === 0 ? `${m / 60} h` : `${minutes} min`;
}
function walk(job) {
  const { graph, flow_id, context: ctx } = job;
  const advance = (handle = 'next') => {
    const edges = graph.edges.filter((e) => e.source === job.node && (e.sourceHandle || 'next') === handle);
    job.node = edges[0]?.target;
  };
  while (job.node && job.visited < 100) {
    const node = graph.nodes.find((n) => n.id === job.node);
    if (!node) break;
    job.visited++;
    const d = node.data;
    if (node.type === 'delay') {
      const date = Math.floor(new Date(d.at).getTime() / 1000);
      const due = d.mode === 'until' ? date : job.clock + Math.max(0, Number(d.minutes) || 0) * 60;
      log(flow_id, 'Delay: ' + (d.mode === 'until' ? d.at : formatDelay(d.minutes)), job);
      advance();
      if (Number.isFinite(due) && due > job.clock) {
        Object.assign(job, { state: 'waiting', due, note: 'Demo: waiting for virtual time' });
        return;
      }
      continue;
    }
    if (node.type === 'email') log(flow_id, 'Email (simulation): ' + (d.subject || 'No subject'), job);
    if (node.type === 'webhook') log(flow_id, 'Outgoing webhook (simulation, no request)', job);
    if (node.type === 'condition') {
      const value = ctx[d.field] ?? ctx[d.field?.replace(/^cf7[_-]/, '')] ?? '';
      const pass = d.op === 'gt' ? Number(value) > Number(d.value) : d.op === 'lt' ? Number(value) < Number(d.value) : d.op === 'contains' ? String(value).includes(d.value) : String(value) === String(d.value);
      log(flow_id, 'Condition: ' + (pass ? 'yes' : 'no'), job);
      advance(pass ? 'yes' : 'no');
    } else advance();
  }
  const stopped = !!job.node && job.visited >= 100;
  Object.assign(job, { state: stopped ? 'failed' : 'done', note: stopped ? 'Demo step limit reached' : 'Simulation completed', due: job.clock });
  log(flow_id, job.note, job);
}
export function simulate(flow, event = null, sample = {}) {
  const { id, graph, active } = flow;
  if (!active) throw Error('The funnel is paused. Click “Save and enable”.');
  const trigger = graph.nodes.find((n) => n.type === 'trigger' && (!event || n.data.event === event));
  if (!trigger) throw Error('No matching “Start” block found.');
  const { event: kind, filter } = trigger.data;
  const ctx = { ...context, ...sample };
  if (kind !== 'order' && kind !== 'status') ctx.order_id = 0;
  const field = ({ status: 'status', order: 'status', cf7: 'form_id', register: 'role' })[kind];
  if (field && filter && sample[field] == null && field !== 'status') ctx[field] = filter;
  if (field && filter && String(filter) !== String(ctx[field])) {
    log(id, `Event “${ctx[field]}” did not pass the “${filter}” filter`);
    return 'The demo event did not pass the start filter.';
  }
  const limit = Number(trigger.data.user_limit) || 0;
  const used = runs.get(id) || 0;
  if (limit > 0 && used >= limit) {
    log(id, 'Run limit for the demo user has been reached.');
    return 'Run limit for the demo user has been reached.';
  }
  runs.set(id, used + 1);
  const job = { id: ++next, flow_id: id, graph: clone(graph), context: ctx, node: trigger.id, clock: tick, visited: 0 };
  jobs.unshift(job);
  if (jobs.length > 100) jobs.length = 100;
  log(id, kind === 'status' ? 'Demo: order status changed to “Completed”' : 'Demo event: ' + kind, job);
  walk(job);
  return job.state === 'waiting' ? 'Event accepted. Click “Fast-forward to the next step”.' : 'Simulation completed. See the log for details.';
}
function due(id) { return jobs.filter((j) => j.flow_id === id && j.state === 'waiting'); }
function runDue(id, skip) {
  const waiting = due(id);
  if (skip && waiting.length) tick = Math.max(tick, Math.min(...waiting.map((j) => j.due)));
  manual = tick;
  for (const job of waiting.filter((j) => j.due <= tick).sort((a, b) => a.due - b.due)) {
    job.clock = job.due;
    walk(job);
  }
  return due(id).length ? 'You can view the next steps with another fast-forward.' : 'No pending steps. Open the log to see the result.';
}
export async function api(path, body = {}, id) {
  body ||= {};
  id = Number(id || body.id || 0);
  switch (path) {
    case 'catalog': return clone(catalog);
    case 'cf7_fields': {
      const fields = [['your-name', 'Name', 'text'], ['your-email', 'Email', 'email'], ['your-message', 'Message', 'textarea']];
      if (String(body.formId) === '2') fields.splice(2);
      return fields.map(([token, label, type]) => ({ key: token, token, label, type }));
    }
    case 'flows': return clone(id ? flows.get(id) : [...flows.values()].map(({ id, title, active }) => ({ id, title, active })));
    case 'save': {
      id ||= ++next;
      flows.set(id, clone({ ...body, id }));
      return { id };
    }
    case 'delete': flows.delete(id); jobs = jobs.filter((j) => j.flow_id !== id); logs = logs.filter((j) => j.flow_id !== id); return {};
    case 'diagnostics': {
      const waiting = due(id);
      return clone({ server: tick, cron: 0, next: tick + 60, manual, first: waiting.length ? Math.min(...waiting.map((j) => j.due)) : 0, ready: waiting.filter((j) => j.due <= tick).length, rows: logs.filter((r) => r.flow_id === id) });
    }
    case 'jobs': return jobs.filter((j) => j.flow_id === id).map(({ id, state, note, due, context }) => ({ id, state, note, due, payload: JSON.stringify({ email: context.email }) }));
    case 'run_due': return runDue(id, false);
    case 'fast_forward': return runDue(id, true);
    case 'test_mail': log(id, 'Test email: simulation, nothing sent'); return { simulated: true };
    case 'letter_templates': return clone(templates);
    case 'letter_template_save': {
      const v = clone({ ...body, key: ++next });
      templates.unshift(v);
      return clone(v);
    }
    case 'webhook_key': return { token: 'demo-not-a-real-key-' + (++next) };
    case 'campaign': return { count: runCampaign(id, String(body.emails || '').split(/\s+/).filter(Boolean).length) };
    case 'campaign_list': return clone([...campaigns.values()].filter((c) => c.flow_id === id));
    case 'campaign_create': {
      const campaign_id = ++next;
      campaigns.set(campaign_id, { id: campaign_id, flow_id: id, state: 'draft', interval_sec: body.interval, counts: { waiting: { n: 0 }, done: { n: 0 } } });
      return { campaign_id };
    }
    case 'campaign_add': {
      const c = campaigns.get(body.campaign_id);
      c.counts.waiting.n += body.emails.length;
      return {};
    }
    case 'campaign_action': {
      const c = campaigns.get(body.campaign_id);
      c.state = body.action === 'pause' ? 'paused' : 'running';
      if (c.state === 'running' && c.counts.waiting.n) {
        c.counts.done.n += runCampaign(id, c.counts.waiting.n);
        c.counts.waiting.n = 0;
      }
      return {};
    }
    default: throw Error('This action is not available in the demo.');
  }
}
function runCampaign(id, count) {
  const flow = flows.get(id);
  if (!flow?.active) throw Error('Save and enable the scenario first.');
  if (count) simulate(flow, 'campaign');
  log(id, `Demo campaign: ${count} recipients (one sample run, nothing sent)`);
  return count;
}