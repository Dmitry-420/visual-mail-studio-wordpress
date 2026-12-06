import { api, simulate, reset, formatDelay, catalog } from "./demo-api.mjs";
import { MSF } from "./demo-env.mjs";
import Letter from "./composer.jsx";
import React, { useState as S, useEffect as E, useContext, useRef, createContext } from "react";
import { createRoot } from "react-dom/client";
import { ReactFlow, Controls, Background, MiniMap, Handle, Position, applyNodeChanges, applyEdgeChanges, addEdge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./style.css";
const titles = {
    trigger: "Start",
    email: "Email",
    delay: "Delay",
    condition: "Condition",
    webhook: "Webhook"
  },
  events = {
    cf7: "Form submitted",
    order: "Order placed",
    status: "Order status changed",
    register: "User registered",
    campaign: "Manual campaign",
    incoming: "Incoming webhook"
  },
  fields = {
    user_id: "User ID",
    total: "Order total",
    status: "Order status",
    form_id: "Form",
    role: "User role",
    email: "Email",
    name: "Name",
    order_id: "Order ID"
  },
  sources = {
    cf7: "forms",
    register: "roles",
    order: "statuses",
    status: "statuses"
  },
  any = {
    forms: "Any form",
    roles: "Any role",
    statuses: "Any status"
  },
  caption = {
    forms: "Contact Form 7 form",
    roles: "User role",
    statuses: "Order status"
  },
  gone = {
    forms: "Selected form is unavailable",
    roles: "Selected role is unavailable",
    statuses: "Selected status is unavailable"
  },
  C = createContext(null);
const uid = () => "n" + Math.random().toString(36).slice(2) + Date.now().toString(36);
const defs = {
  trigger: {
    event: "register",
    filter: ""
  },
  email: {
    subject: "Welcome!",
    body: "<p>Hello, {{name}}!</p>"
  },
  delay: {
    mode: "minutes",
    minutes: "60",
    at: ""
  },
  condition: {
    field: "total",
    op: "gt",
    value: "5000"
  },
  webhook: {
    url: ""
  }
};
function node(type, x, y) {
  return {
    id: uid(),
    type,
    position: {
      x,
      y
    },
    data: {
      ...defs[type]
    }
  };
}
function fresh() {
  let a = node("trigger", 40, 100),
    b = node("email", 350, 100);
  return {
    nodes: [a, b],
    edges: [{
      id: uid(),
      source: a.id,
      target: b.id,
      sourceHandle: "next"
    }]
  };
}
function label(c, s, v, old) {
  if (!v) return any[s];
  if (!c) return "Loading reference data…";
  return c[s]?.find(o => o.value === String(v))?.label || [gone[s], old].filter(Boolean).join(": ");
}
function offline(c, e) {
  return !!c && (e === "cf7" && !c.cf7 || ["order", "status"].includes(e) && !c.woo);
}
function Block({
  type,
  data: d,
  selected
}) {
  let c = useContext(C),
    s = sources[d.event],
    txt = type === "trigger" ? events[d.event] : type === "email" ? d.subject : type === "delay" ? d.mode === "until" ? d.at : formatDelay(d.minutes) : type === "condition" ? fields[d.field] || "Condition" : d.url;
  return <div className={"card " + type + (selected ? " chosen" : "")}>
      {type !== "trigger" && <Handle type="target" position={Position.Left} />}
      <small>{titles[type]}</small>
      <strong>{txt}</strong>
      {type === "trigger" && s && <span>
          {d.event === "order" && <small>
              Only at checkout. To react to subsequent changes,
              Select «Order status changed».
            </small>}
          {offline(c, d.event) ? "Integration disabled" : label(c, s, d.filter, d.filterLabel)}
        </span>}
      {(type === "condition" ? ["yes", "no"] : ["next"]).map((h, i) => <React.Fragment key={h}>
          {type === "condition" && <em style={{
        top: i ? "65%" : "10%"
      }}>{i ? "No" : "Yes"}</em>}
          <Handle type="source" id={h} position={Position.Right} style={{
        top: type === "condition" ? i ? "80%" : "25%" : "50%"
      }} />
        </React.Fragment>)}
    </div>;
}
const types = Object.fromEntries(Object.keys(titles).map(k => [k, Block]));
function Picker({
  source: s,
  value: v,
  change,
  allowAll = true,
  old = ""
}) {
  const c = useContext(C),
    [q, Q] = S("");
  if (!c) return <p>List unavailable. Click “Refresh lists”.</p>;
  let opts = c[s] || [],
    current = opts.find(o => o.value === String(v)),
    filtered = opts.filter(o => o.label.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()));
  if (current && !filtered.includes(current)) filtered = [current, ...filtered];
  return <fieldset>
      <legend>{caption[s]}</legend>
      {(opts.length > 1 || q) && <input aria-label={"Search: " + caption[s]} placeholder="Search by name…" value={q} onChange={e => Q(e.target.value)} />}
      <select aria-label={caption[s]} value={String(v ?? "")} onChange={e => {
      let v = e.target.value;
      change(v, opts.find(o => o.value === v)?.label || "");
      Q("");
    }}>
        <option value="" disabled={!allowAll}>
          {allowAll ? any[s] : "Choose from the list"}
        </option>
        {v && !current && <option disabled value={v}>
            {gone[s]}
            {old ? " — " + old : ""}
          </option>}
        {filtered.map(o => <option key={o.value} value={o.value}>
            {o.label}
            {opts.some(p => p !== o && p.label === o.label) ? " (#" + o.value + ")" : ""}
          </option>)}
      </select>
      {v && !current && <p className="warn">
          {gone[s]}. Choose a replacement. There will be no automatic replacement with “any”.
        </p>}
      {!opts.length ? <small>
          {s === "forms" ? "No published forms. Create a form in Contact Form 7 and refresh the list." : "No options available."}
        </small> : q && !opts.some(o => o.label.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())) && <small>No matches.</small>}
    </fieldset>;
}
function Monitor({
  id,
  active
}) {
  const [x, X] = S(null),
    [err, Err] = S(""),
    [busy, B] = S(false),
    [seq, F] = S(0);
  E(() => {
    let alive = true,
      t;
    async function load() {
      try {
        let r = await api("diagnostics", null, id);
        if (alive) {
          X(r);
          Err("");
        }
      } catch (e) {
        if (alive) Err(e.message);
      } finally {
        if (alive) t = setTimeout(load, 6000);
      }
    }
    load();
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id, seq]);
  let fmt = t => Number(t) ? new Date(Number(t) * 1000).toLocaleString() : "never";
  return <section>
      <h2>Log and diagnostics</h2>
      <p>
        Site events and steps of this funnel, newest first. Refreshed every 6
        seconds.
      </p>
      {err && <p className="warn">{err}</p>}
      {x && <>
          <p>
            <b>Last cron run (demo):</b> {fmt(x.cron)} ·{" "}
            <b>Next demo tick:</b> {fmt(x.next)} ·{" "}
            <b>Manual run:</b> {fmt(x.manual)}
          </p>
          <p>
            <b>Ready to process:</b> {x.ready} · <b>Next task:</b>{" "}
            {x.first ? fmt(x.first) : "none"}
          </p>
          {(x.disabled || !x.next || Number(x.next) < x.server - 90 || x.scheduleError) && <p className="warn">
              {x.disabled ? "WP-Cron auto-run on visits is disabled. A host cron is required. " : ""}
              {!x.next ? "The msf_tick event is not scheduled. " : Number(x.next) < x.server - 90 ? "Scheduler is late. Check the cron on your host. " : ""}
              {x.scheduleError}
            </p>}
          <button disabled={busy || !active} onClick={async () => {
        if (!confirm("Process due tasks for this funnel? This may send real emails.")) return;
        B(true);
        try {
          await api("run_due", {
            id
          });
          F(v => v + 1);
        } catch (e) {
          Err(e.message);
        } finally {
          B(false);
        }
      }}>
            Process due now
          </button>
          <p>
            The button does not bypass the delay. Time is shown in the browser time zone;
            the due time in the delay record uses the site time zone.
          </p>
          {!x.rows.length ? <p>
              No events yet.
            </p> : <table className="widefat striped">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Order / run</th>
                  <th>What happened</th>
                </tr>
              </thead>
              <tbody>
                {x.rows.map(r => <tr key={r.id}>
                    <td>{fmt(r.ts)}</td>
                    <td>
                      {Number(r.order_id) ? "Order #" + r.order_id : "—"} ·{" "}
                      {Number(r.job_id) ? "run #" + r.job_id : Number(r.flow_id) ? "funnel" : "site"}
                    </td>
                    <td>{r.detail}</td>
                  </tr>)}
              </tbody>
            </table>}
        </>}
    </section>;
}
function splitEmails(v) {
  return [...new Set(v.trim().toLowerCase().split(/[\s,;]+/).filter(Boolean))];
}
function Audience({
  text,
  update,
  locked,
  enable,
  busy,
  id
}) {
  const [interval, Set] = S("2"),
    [loading, Busy] = S(false),
    [message, Msg] = S(""),
    [list, L] = S([]),
    [tick, Tick] = S(0),
    [upload, Up] = S(0);
  let addresses = splitEmails(text),
    invalid = addresses.filter(x => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  async function refresh() {
    L(await api("campaign_list", null, id));
  }
  E(() => {
    if (!id) return;
    let live = true;
    const load = () => api("campaign_list", null, id).then(v => {
      if (live) L(v);
    }).catch(e => {
      if (live) Msg(e.message);
    });
    load();
    let t = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id, tick]);
  async function control(cid, action) {
    Busy(true);
    try {
      await api("campaign_action", {
        id,
        campaign_id: cid,
        action
      });
      await refresh();
    } catch (e) {
      Msg(e.message);
    } finally {
      Busy(false);
    }
  }
  async function create() {
    if (!confirm("Create and start a campaign for " + addresses.length + " addresses?")) return;
    Busy(true);
    Msg("");
    let key = uid(),
      cid;
    try {
      let r = await api("campaign_create", {
        id,
        batch: key,
        interval: Number(interval) * 60
      });
      cid = r.campaign_id;
      for (let i = 0; i < addresses.length; i += 200) {
        await api("campaign_add", {
          id,
          campaign_id: cid,
          emails: addresses.slice(i, i + 200)
        });
        Up(Math.min(i + 200, addresses.length));
      }
      await api("campaign_action", {
        id,
        campaign_id: cid,
        action: "start"
      });
      Msg("Campaign started. The first email will be processed by the scheduler.");
      update("");
      Up(0);
      Tick(t => t + 1);
    } catch (e) {
      Msg("Error: " + e.message + (cid ? " Draft №" + cid + " saved; it was not started." : ""));
    } finally {
      Busy(false);
    }
  }
  return <section>
      <h2>Recipients and launch</h2>
      <p>
        Paste addresses or upload a text file: one address per
        line, separated by commas or semicolons. Duplicates are removed. Send
        only to subscribers who opted in.
      </p>
      <label>
        TXT / CSV file (addresses only){" "}
        <input type="file" accept=".txt,.csv,text/plain,text/csv" onChange={async e => {
        let f = e.target.files[0];
        if (f) update(await f.text());
        e.target.value = "";
      }} />
      </label>
      <label>
        Addresses
        <textarea rows="7" placeholder="one@example.com&#10;two@example.com" value={text} onChange={e => update(e.target.value)} />
      </label>
      <p>
        Unique addresses: <b>{addresses.length}</b>.{" "}
        {invalid.length ? "Invalid: " + invalid.length + " — " + invalid.slice(0, 5).join(", ") : ""}
      </p>
      <label>
        Interval between emails, minutes{" "}
        <input type="number" min="1" max="1440" value={interval} onChange={e => Set(e.target.value)} />
      </label>
      <p>
        Each wp_mail call takes one interval, including a retry after
        an error. On error the campaign is paused automatically.
      </p>
      {locked && <p>
          Save and enable the funnel first.{" "}
          <button disabled={busy || loading} onClick={enable}>
            Save and enable
          </button>
        </p>}
      <button className="primary" disabled={busy || loading || locked || !addresses.length || addresses.length > 20000 || invalid.length || interval < 1 || interval > 1440 || !Number.isInteger(Number(interval))} onClick={create}>
        Create and start · {addresses.length}
      </button>
      {loading && <p>
          Addresses uploaded: {upload} of {addresses.length}…
        </p>}
      {message && <p role="status">{message}</p>}
      <h2>Campaigns of this funnel</h2>
      {list.length === 0 && <p>No campaigns yet.</p>}
      {list.map(c => {
      let counts = c.counts || {},
        n = k => Number(counts[k]?.n || 0),
        total = Object.values(counts).reduce((a, x) => a + Number(x.n), 0);
      return <article key={c.id}>
            <b>Campaign #{c.id}</b> ·{" "}
            {(c.state === "running" && total > 0 && n("waiting") + n("working") === 0 ? "Completed" : {
          running: "Running",
          paused: "Paused",
          draft: "Draft"
        }[c.state]) || c.state}{" "}
            · interval {c.interval_sec / 60} min
            <br />
            Total: {total} · completed: {n("done")} · waiting: {n("waiting")} ·
            in progress: {n("working")} · errors: {n("failed") + n("uncertain")} ·
            unsubscribed: {n("stopped")}
            <br />
            Next send no earlier than:{" "}
            {Number(c.next_at) ? new Date(Number(c.next_at) * 1000).toLocaleString() : "after cron runs"}
            <br />
            {c.state === "running" && <button disabled={loading} onClick={() => control(c.id, "pause")}>
                Pause
              </button>}
            {c.state === "paused" && <button disabled={loading || locked} onClick={() => control(c.id, "resume")}>
                Resume
              </button>}
          </article>;
    })}
    </section>;
}
function IncomingSetup({
  id
}) {
  const [value, V] = S(null),
    [error, E] = S(""),
    [busy, B] = S(false);
  return <div>
      <p>
        In the production version, an external service sends a POST to the funnel URL with email, name, and
        a unique event_id. Pass the key in the X-MSF-Token header.
      </p>
      {!id ? <p>Save the funnel first.</p> : <>
          <code>{MSF.url + "webhook/" + id}</code>
          <p>
            <button disabled={busy} onClick={async () => {
          if (!confirm("Create a new key? The old key will stop working immediately.")) return;
          B(true);
          try {
            V(await api("webhook_key", {
              id
            }));
            E("");
          } catch (e) {
            E(e.message);
          } finally {
            B(false);
          }
        }}>
              Create / replace key
            </button>
          </p>
          {value && <>
              <label>
                Sample key (non-functional)
                <input readOnly value={value.token} onFocus={e => e.target.select()} />
              </label>
              <small>
                After the editor is closed the key is no longer shown. When replacing it,
                update it in the external service.
              </small>
            </>}
          {error && <p className="warn">{error}</p>}
          <pre>
            {'{"email":"client@example.com","name":"John","event_id":"form-123"}'}
          </pre>
          <p>
            The same event_id and email are not triggered twice. For a new
            request use a new event_id.
          </p>
        </>}
    </div>;
}
function CF7Fields({
  formId,
  onChoose
}) {
  const [fields, F] = S([]),
    [error, SetError] = S(""),
    [loading, L] = S(false);
  E(() => {
    let alive = true;
    F([]);
    SetError("");
    if (!formId) return;
    L(true);
    api("cf7_fields", {
      formId
    }).then(v => {
      if (alive) F(v);
    }).catch(e => {
      if (alive) SetError(e.message);
    }).finally(() => {
      if (alive) L(false);
    });
    return () => {
      alive = false;
    };
  }, [formId]);
  return <section>
      <b>Fields of the selected form</b>
      {loading && <p>Loading fields…</p>}
      {error && <p className="warn">{error}</p>}
      {!loading && !error && !fields.length && <p>CF7 tags not found. Make sure the form has named fields.</p>}
      {!!fields.length && <>
          <p>
            Values are available in emails and outgoing webhooks. The plugin uses
            this form's fields only within a specific submission; user meta is not
            created.
          </p>
          <div className="cf7-map">
            {fields.map(f => <div key={f.key}>
                <code>{"{{" + f.token + "}}"}</code>
                <span>{f.label}</span>
                {onChoose ? <button type="button" onClick={() => onChoose(f.token)} title="Use in condition">
                    Select
                  </button> : <small>{f.type}</small>}
              </div>)}
          </div>
        </>}
    </section>;
}
function App() {
  const [initial] = S(reset);
  const [c, Cs] = S(catalog),
    [list, L] = S([]),
    [id, I] = S(initial.id),
    [title, T] = S(initial.title),
    [active, A] = S(initial.active),
    [g, G] = S(initial.graph),
    [sel, Q] = S(initial.graph.nodes[0].id),
    [msg, M] = S(""),
    [busy, B] = S(false),
    [dirty, D] = S(false),
    [tab, V] = S("edit"),
    [jobs, J] = S([]),
    [emails, U] = S(""),
    [batch, H] = S(uid),
    [layoutKey, bumpLayout] = S(0),
    [simKey, bumpSim] = S(0);
  let undoRef = useRef([]),
    redoRef = useRef([]);
  let n = g.nodes.find(x => x.id === sel),
    d = n?.data || {},
    s = sources[d.event];
  async function catalogs() {
    try {
      let data = await api("catalog");
      Cs(data);
      return data;
    } catch (e) {
      Cs(null);
      throw e;
    }
  }
  async function act(fn) {
    if (busy) return;
    B(true);
    M("");
    try {
      await fn();
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  async function refresh() {
    L(await api("flows"));
  }
  E(() => {
    act(() => Promise.all([refresh(), catalogs()]));
  }, []);
  function edit(fn) {
    undoRef.current.push(g);
    if (undoRef.current.length > 100) undoRef.current.shift();
    redoRef.current = [];
    D(true);
    G(fn);
  }
  function undo() {
    let v = undoRef.current.pop();
    if (!v) return;
    redoRef.current.push(g);
    G(v);
    D(true);
  }
  function redo() {
    let v = redoRef.current.pop();
    if (!v) return;
    undoRef.current.push(g);
    G(v);
    D(true);
  }
  function patch(data) {
    edit(g => ({
      ...g,
      nodes: g.nodes.map(x => x.id === sel ? {
        ...x,
        data: {
          ...x.data,
          ...data
        }
      } : x)
    }));
  }
  function open(p) {
    undoRef.current = [];
    redoRef.current = [];
    bumpLayout(x => x + 1);
    I(p.id);
    G(p.graph);
    Q(p.graph.nodes.find(n => n.type === "trigger")?.id || "");
    T(p.title);
    A(p.active);
    V("edit");
    D(false);
    U("");
    H(uid());
  }
  async function enter(p) {
    open(p);
    await catalogs();
  }
  async function save(live) {
    let r = await api("save", {
      id,
      title,
      active: live,
      graph: g
    });
    I(r.id);
    A(live);
    D(false);
    await refresh();
    M(live ? "Saved and enabled." : "Saved as paused.");
  }
  function input(k, label, type = "text") {
    return <label>
        {label}
        <input type={type} value={d[k] ?? ""} onChange={e => patch({
        [k]: e.target.value
      })} />
      </label>;
  }
  function select(k, label, opts, onchange) {
    return <label>
        {label}
        <select value={d[k]} onChange={e => onchange ? onchange(e.target.value) : patch({
        [k]: e.target.value
      })}>
          {Object.entries(opts).map(([v, l]) => <option key={v} value={v} disabled={k === "event" && offline(c, v)}>
              {l}
              {k === "event" && offline(c, v) ? " — plugin is not active" : ""}
            </option>)}
        </select>
      </label>;
  }
  return <C.Provider value={c}>
      <main className="msf">
        <header><h1>Visual Mail Studio</h1></header>
        {msg && <p role="status" className="noticebox">
            {msg}
          </p>}
        {id === null ? <>
            <button disabled={busy} onClick={() => act(() => enter({
          id: 0,
          title: "New funnel",
          active: false,
          graph: fresh()
        }))}>
              ＋ Create funnel
            </button>
            {list.map(p => <article key={p.id}>
                <b>{p.title}</b> · {p.active ? "Running" : "Paused"}{" "}
                <button onClick={() => act(async () => enter(await api("flows", null, p.id)))}>
                  Open
                </button>
              </article>)}
          </> : <>
            <nav>
              <button onClick={() => {
            if (!dirty || confirm("Leave without saving?")) {
              I(null);
              D(false);
              M("");
            }
          }}>
                ← List
              </button>
              <input aria-label="Name" value={title} onChange={e => {
            T(e.target.value);
            D(true);
          }} />
              <b>
                {active ? "Active" : "Paused"}
                {dirty ? " •" : ""}
              </b>
              <button disabled={busy} onClick={() => act(() => save(false))}>
                Save as paused
              </button>
              <button className="primary" disabled={busy || !c} onClick={() => act(() => save(true))}>
                Save and enable
              </button>
            </nav>
            <nav>
              <button onClick={undo} disabled={!undoRef.current.length}>
                ↶ Undo
              </button>
              <button onClick={redo} disabled={!redoRef.current.length}>
                ↷ Redo
              </button>
              <button onClick={() => V("edit")}>Editor</button>
              {!!id && <>
                  <button onClick={() => V("trace")}>
                    Log and diagnostics
                  </button>
                  <button onClick={() => act(async () => {
              J(await api("jobs", null, id));
              V("jobs");
            })}>
                    Queue / refresh
                  </button>
                  {g.nodes.some(n => n.type === "trigger" && n.data.event === "campaign") && <button onClick={() => V("send")}>
                      Recipients and launch
                    </button>}
                </>}
            </nav>
            {tab === "edit" ? <>
                <nav>
                  {Object.entries(titles).map(([k, t]) => <button key={k} onClick={() => {
              let a = node(k, 80 + g.nodes.length % 4 * 65, 180 + g.nodes.length % 5 * 45);
              edit(g => ({
                ...g,
                nodes: [...g.nodes, a]
              }));
              Q(a.id);
            }}>
                      ＋ {t}
                    </button>)}
                </nav>
                <div className="layout">
                  <div className="canvas" tabIndex={0} onKeyDown={e => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
                e.preventDefault();
                e.shiftKey ? redo() : undo();
              } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
                e.preventDefault();
                redo();
              } else if ((e.key === "Backspace" || e.key === "Delete") && !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}>
                    <ReactFlow key={layoutKey} fitView fitViewOptions={{
                padding: 0.12
              }} minZoom={0.18} zoomOnScroll={false} nodes={g.nodes} edges={g.edges} nodeTypes={types} onNodeClick={(_, n) => Q(n.id)} onPaneClick={() => Q("")} onNodesChange={xs => {
                if (xs.some(x => x.type === "remove")) return;
                const update = g => ({
                  ...g,
                  nodes: applyNodeChanges(xs, g.nodes)
                });
                if (xs.some(x => x.type === "position")) edit(update);else G(update);
              }} onEdgesChange={xs => {
                if (xs.some(x => x.type === "remove")) return;
                edit(g => ({
                  ...g,
                  edges: applyEdgeChanges(xs, g.edges)
                }));
              }} onConnect={v => edit(g => ({
                ...g,
                edges: addEdge(v, g.edges.filter(e => e.source !== v.source || e.sourceHandle !== v.sourceHandle))
              }))}>
                      <Background />
                      <Controls />
                      <MiniMap pannable zoomable />
                    </ReactFlow>
                  </div>
                  <aside>
                    {n ? <>
                        <h2>{titles[n.type]}</h2>
                        {n.type === "trigger" && <>
                            {select("event", "When should the scenario run?", Object.fromEntries(Object.entries(events).filter(([k]) => k === d.event || !offline(c, k))), v => patch({
                    event: v,
                    filter: "",
                    filterLabel: ""
                  }))}
                            <label>
                              Run limit per user
                              <input type="number" min="0" max="100000" step="1" value={d.user_limit ?? ""} onChange={e => patch({
                      user_limit: e.target.value
                    })} placeholder="Unlimited" />
                            </label>
                            <small>
                              Empty or 0 — unlimited. All queued runs
                              of this funnel are counted,
                              including previous and unfinished ones.
                            </small>
                            {d.event === "order" && <small>
                                Only at checkout. To react to
                                subsequent changes, select “Order
                                status changed”.
                              </small>}
                            {offline(c, d.event) ? <p className="warn">
                                Activate{" "}
                                {d.event === "cf7" ? "Contact Form 7" : "WooCommerce"}{" "}
                                and refresh the lists.
                              </p> : s && <Picker key={n.id + d.event} source={s} value={d.filter} old={d.filterLabel} change={(filter, filterLabel) => patch({
                    filter,
                    filterLabel
                  })} />}
                            {s && <button disabled={busy} onClick={() => act(async () => {
                    let data = await catalogs();
                    M("Refreshed: " + {
                      forms: "forms",
                      roles: "roles",
                      statuses: "statuses"
                    }[s] + " — " + data[s].length);
                  })}>
                                {busy ? "Loading…" : {
                      forms: "Refresh forms",
                      roles: "Refresh roles",
                      statuses: "Refresh statuses"
                    }[s]}
                              </button>}
                            {d.event === "campaign" && <>
                                <p>
                                  The scenario will run only for the addresses
                                  you select and confirm.
                                </p>
                                <button className="primary" onClick={() => V("send")}>
                                  Select recipients →
                                </button>
                              </>}
                            {d.event === "cf7" && d.filter && <CF7Fields key={d.filter} formId={d.filter} />}
                            {d.event === "incoming" && <IncomingSetup key={id} id={id} />}
                          </>}
                        {n.type === "delay" && <>
                            {select("mode", "Wait", {
                    minutes: "Interval",
                    until: "Until date"
                  })}
                            {d.mode === "until" ? input("at", "Date and time · " + MSF.timezone, "datetime-local") : input("minutes", "Minutes", "number")}
                          </>}
                        {n.type === "condition" && <>
                            {select("field", "Check", fields, v => patch({
                    field: v,
                    op: "eq",
                    value: ""
                  }))}
                            {<>
                                {g.nodes.some(x => x.type === "trigger" && x.data.event === "cf7" && x.data.filter) && <CF7Fields formId={g.nodes.find(x => x.type === "trigger" && x.data.event === "cf7").data.filter} onChoose={field => patch({
                      field,
                      op: "eq",
                      value: ""
                    })} />}
                                {select("op", "Comparison", {
                      eq: "Equals",
                      gt: "Numerically greater",
                      lt: "Numerically less",
                      contains: "Contains"
                    })}
                                {d.op === "eq" && ["form_id", "status", "role"].includes(d.field) ? <Picker key={d.field} allowAll={false} source={{
                      form_id: "forms",
                      role: "roles",
                      status: "statuses"
                    }[d.field]} value={d.value} change={value => patch({
                      value
                    })} /> : input("value", "Value")}
                              </>}
                          </>}
                        {n.type === "webhook" && input("url", "Payload URL", "url")}
                        {n.type === "email" && <Letter key={n.id} d={d} patch={patch} api={api} formId={g.nodes.find(x => x.type === "trigger" && x.data.event === "cf7")?.data.filter} />}
                        <hr />
                        <button onClick={() => {
                  edit(g => ({
                    nodes: g.nodes.filter(x => x.id !== sel),
                    edges: g.edges.filter(e => e.source !== sel && e.target !== sel)
                  }));
                  Q("");
                }}>
                          Delete block
                        </button>
                      </> : <p>Select a block on the canvas.</p>}
                  </aside>
                </div>
              </> : tab === "trace" ? <Monitor key={simKey} id={id} active={active} /> : tab === "jobs" ? <section>
                <h2>Last 100 runs</h2>
                {!jobs.length ? "Queue is empty" : jobs.map(j => <article key={j.id}>
                        #{j.id} · {JSON.parse(j.payload).email} · {j.state} ·{" "}
                        {j.note} · {new Date(j.due * 1000).toLocaleString()}
                      </article>)}
              </section> : <Audience id={id} text={emails} update={U} locked={!id || dirty || !active} enable={() => act(() => save(true))} ready={!!c} busy={busy} send={addresses => act(async () => {
          if (!confirm("Queue the scenario for addresses: " + addresses.length + "?")) return;
          let r = await api("campaign", {
            id,
            emails: addresses.join("\n"),
            batch
          });
          M("Queued: " + r.count + " of " + addresses.length + ". See the log for results.");
          U("");
          H(uid());
          V("trace");
        })} />}
            {!!id && !active && <button onClick={() => act(async () => {
          if (confirm("Delete the funnel and its queue?")) {
            await api("delete", {
              id
            });
            I(null);
            D(false);
            await refresh();
          }
        })}>
                Delete funnel
              </button>}
          </>}
      </main>
    </C.Provider>;
}
createRoot(document.querySelector("#msf-root")).render(<App />);