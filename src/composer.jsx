import { selectDemoImage } from "./demo-env.mjs";
import { inertDocument } from "./layout.mjs";
import { LayoutForm } from "./layout-ui.jsx";
import { render } from "./templates.jsx";
import { importMail } from "./layout.mjs";
import Templates from "./templates.jsx";
import Surface from "./surface.jsx";
import { pads } from "./letter.mjs";
import React, { useState as S, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { names, block, empty, compile, issue } from "./letter.mjs";
import "./composer.css";
const tags = {
  name: "Name",
  email: "Email",
  order_id: "Order ID",
  total: "Order total",
  status: "Status",
  role: "Role",
  form_id: "Form",
  unsubscribe_url: "Unsubscribe"
};
function Pick({
  onPick,
  extra
}) {
  return <select aria-label="Insert variable" value="" onChange={e => onPick("{{" + e.target.value + "}}")}>
      <option value="">Insert variable…</option>
      {Object.entries({
      ...tags,
      ...extra
    }).map(([k, v]) => <option value={k} key={k}>
          {v}
        </option>)}
    </select>;
}
function Text({
  label,
  value,
  change,
  extra,
  rich = false
}) {
  let ref = useRef(null);
  function insert(a, z = "") {
    let el = ref.current,
      l = el.selectionStart,
      r = el.selectionEnd,
      has = r > l;
    if (!has) {
      el.focus();
      return;
    }
    let mid = value.slice(l, r);
    change(value.slice(0, l) + a + mid + z + value.slice(r));
    requestAnimationFrame(() => {
      el.focus();
      let pos = l + a.length + mid.length + z.length;
      el.setSelectionRange(pos, pos);
    });
  }
  return <div>
      <label>
        {label}
        <textarea ref={ref} rows={rich ? 4 : 1} value={value} onChange={e => change(e.target.value)} />
      </label>
      <div className="tools">
        {rich && <>
            <button onClick={() => insert("**", "**")}>
              <b>Bold</b>
            </button>
            <button onClick={() => insert("__", "__")}>
              <i>Italic</i>
            </button>
          </>}
        <Pick extra={extra} onPick={t => {
        let el = ref.current;
        let l = el.selectionStart,
          r = el.selectionEnd;
        change(value.slice(0, l) + t + value.slice(r));
        requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(l + t.length, l + t.length);
        });
      }} />
      </div>
    </div>;
}
function Form({
  b,
  set,
  extra
}) {
  let f = (key, label, type = "text") => <label>
      {label}
      <input type={type} value={b[key] ?? ""} onChange={e => set({
      ...b,
      [key]: e.target.value
    })} />
    </label>;
  function media(key) {
    selectDemoImage(v => change({
      [key]: v.url,
      ...(key === "src" ? {
        alt: v.alt || b.alt
      } : {})
    }));
  }
  return <>
      {b.type === "columns" ? b.cells.map((c, i) => {
      let up = x => set({
        ...b,
        cells: b.cells.map((v, j) => j === i ? x : v)
      });
      return <fieldset key={i}>
              <legend>Column {i + 1}</legend>
              <select aria-label="Column type" value={c.type} onChange={e => up(block(e.target.value))}>
                {["button", "image", "text", "heading", "panel"].map(k => <option key={k} value={k}>
                    {names[k]}
                  </option>)}
              </select>
              <Form b={c} set={up} extra={extra} />
            </fieldset>;
    }) : <>
          {!["image", "line", "space"].includes(b.type) && <Text label="Block text" value={b.text} change={text => set({
        ...b,
        text
      })} rich extra={extra} />}{" "}
          {b.type === "image" && <>
              {f("src", "Image URL (HTTPS)")}
              <button onClick={() => media("src")}>Choose from media library</button>
              {f("alt", "Image description")}
              {f("width", "Width, px", "number")}
            </>}
          {!["line", "space"].includes(b.type) && <>
              {f("url", "Link (required for buttons)")}
              <label>
                Alignment
                <select value={b.align} onChange={e => set({
            ...b,
            align: e.target.value
          })}>
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </label>
            </>}
          {b.type === "button" && <>
              {f("radius", "Corner radius, px", "number")}
              {f("icon", "Button icon (HTTPS)")}
              <button onClick={() => media("icon")}>Choose icon</button>
            </>}
          {b.type !== "image" && <>
              {f("color", "Color", "color")}
              {b.type !== "line" && f("size", b.type === "space" ? "Height, px" : "Text size, px", "number")}
            </>}
          {["panel", "button"].includes(b.type) && f("bg", "Background color", "color")}
        </>}
    </>;
}
const demo = {
  name: "Anna",
  email: "demo@example.org",
  order_id: "12345",
  total: "3 500",
  status: "completed",
  role: "customer",
  form_id: "1",
  unsubscribe_url: "https://example.org/"
};
function Studio({
  d,
  patch,
  api,
  close,
  formId,
  initial,
  swap,
  library,
  remember
}) {
  let [m, M] = S(() => initial?.design || ((d.design?.tpl != null || !d.design) && d.body ? importMail(d.body) : d.design) || empty()),
    [subject, T] = S(initial?.subject || d.subject || ""),
    [ix, I] = S(0),
    [mobile, P] = S(false),
    [kind, K] = S("text"),
    [email, A] = S("anna@example.invalid"),
    [msg, N] = S(""),
    [busy, B] = S(false),
    [extra, X] = S({});
  let [tab, Tab] = S("Elements"),
    [cell, Cell] = S(-1);
  let [path, Path] = S("");
  let b = m.blocks[ix],
    drag = useRef(null),
    dirty = useRef(!!initial),
    past = useRef([]),
    future = useRef([]);
  function update(v) {
    past.current.push(m);
    if (past.current.length > 100) past.current.shift();
    future.current = [];
    dirty.current = true;
    M(v);
    N("");
  }
  function undo() {
    let v = past.current.pop();
    if (!v) return;
    future.current.push(m);
    M(v);
  }
  function redo() {
    let v = future.current.pop();
    if (!v) return;
    past.current.push(m);
    M(v);
  }
  function blocks(bs) {
    update({
      ...m,
      blocks: bs
    });
  }
  function put(x) {
    blocks(m.blocks.map((v, j) => j === ix ? x : v));
  }
  function move(i, j) {
    if (i === null || j < 0 || j >= m.blocks.length) return;
    let arr = [...m.blocks];
    arr.splice(j, 0, arr.splice(i, 1)[0]);
    blocks(arr);
    I(j);
  }
  function leave() {
    if (!dirty.current || confirm("Close without applying changes?")) close();
  }
  useEffect(() => {
    let key = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if ((e.key === "Backspace" || e.key === "Delete") && !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) && !e.target.isContentEditable) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    let root = document.querySelector("[role=dialog][aria-label=\"Email builder\"]");
    root?.addEventListener("keydown", key, true);
    return () => root?.removeEventListener("keydown", key, true);
  }, [m]);
  useEffect(() => {
    if (!formId) return;
    let live = true;
    api("cf7_fields", {
      formId
    }).then(rows => {
      if (live && Array.isArray(rows)) X(Object.fromEntries(rows.map(r => [r.token, r.label])));
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, [formId]);
  let html = compile(m, subject);
  let pre = html.replace(/\{\{([\w-]+)\}\}/g, (_, k) => demo[k] || "Sample");
  let validate = () => !subject.trim() ? "Please enter a subject." : issue(m);
  function tpl(which) {
    if (m.blocks.length && !confirm("Replace the current blocks in the editor?")) return;
    update(empty());
    I(0);
  }
  async function test() {
    let err = validate();
    if (err) return N(err);
    if (!email.trim()) return N("Please enter the test recipient address.");
    B(true);
    try {
      await api("test_mail", {
        id: 0,
        email,
        subject,
        body: html
      });
      N("Test completed in the browser. The email was not sent.");
    } catch (e) {
      N(e.message);
    } finally {
      B(false);
    }
  }
  return createPortal(<div className="msf msf-compose" role="dialog" aria-modal="true" aria-label="Email builder">
      <header>
        <strong>Email builder</strong>
        <button type="button" onClick={undo} disabled={!past.current.length}>
          ↶ Undo
        </button>
        <button type="button" onClick={redo} disabled={!future.current.length}>
          ↷ Redo
        </button>
        <button disabled={busy} onClick={async () => {
        let err = validate();
        if (err) return N(err);
        let name = prompt("Custom template name", subject);
        if (!name?.trim()) return;
        B(true);
        try {
          await remember({
            name: name.trim(),
            subject,
            design: m
          });
          N("Saved to “My templates”.");
        } catch (e) {
          N(e.message);
        } finally {
          B(false);
        }
      }}>
          Save as template
        </button>
        <button onClick={leave}>Close</button>
        <button className="primary" onClick={() => {
        let err = validate();
        if (err) return N(err);
        if (!d.design && d.body && !confirm("Replace the current HTML of this block with the new layout? The original HTML will be available for restore.")) return;
        patch({
          design: m,
          subject,
          body: html,
          ...(!d.design ? {
            previousHtml: d.body,
            previousSubject: d.subject
          } : {})
        });
        close();
      }}>
          Apply to block
        </button>
      </header>
      {msg && <div role="status" className="noticebox">
          {msg}
        </div>}
      <div className="workgrid">
        <main className="sheetarea">
          <div className="viewtools">
            <button className={!mobile ? "sel" : ""} onClick={() => P(false)}>
              Desktop
            </button>
            <button className={mobile ? "sel" : ""} onClick={() => P(true)}>
              Phone
            </button>
            <small>Click — select · double-click — edit text</small>
          </div>
          <Surface m={m} ix={ix} cell={cell} mobile={mobile} choose={(i, j) => {
          I(i);
          Path(typeof j === "string" ? j : "");
          Cell(typeof j === "number" ? j : -1);
          Tab("Settings");
        }} edit={(i, x) => blocks(m.blocks.map((v, j) => j === i ? x : v))} add={() => Tab("Elements")} move={move} />
        </main>
        <div className="rail">
          <nav>
            {["Elements", "Settings", "Email"].map(v => <button key={v} className={tab === v ? "sel" : ""} onClick={() => Tab(v)}>
                {v}
              </button>)}
          </nav>
          {tab === "Elements" ? <>
              <h3>Add to canvas</h3>
              <div className="tiles">
                {Object.entries({
              ...names,
              trio: "Three columns",
              hero: "Cover"
            }).map(([k, v], j) => <button key={k} onClick={() => {
              let x = k === "trio" ? block("columns", {
                cells: [block("image"), block("image"), block("image")]
              }) : k === "hero" ? block("heading", {
                text: "Your heading",
                fill: "#244d3b",
                color: "#ffffff",
                top: 180,
                bottom: 30,
                align: "center"
              }) : block(k);
              let at = m.blocks.length ? ix + 1 : 0,
                bs = [...m.blocks];
              bs.splice(at, 0, x);
              blocks(bs);
              I(at);
              Cell(-1);
              Tab("Settings");
            }}>
                    <b>
                      {["H", "¶", "▧", "▣", "❝", "─", "↕", "◫", "▥", "▨"][j]}
                    </b>
                    {v}
                  </button>)}
              </div>
              <hr />
              <Templates library={library} apply={v => {
            if (!dirty.current || confirm("Replace the current draft?")) swap(v);
          }} />
            </> : tab === "Email" ? <>
              <Text label="Email subject" value={subject} change={v => {
            dirty.current = true;
            T(v);
          }} extra={extra} />
              <Text label="Preheader" value={m.preheader} change={v => update({
            ...m,
            preheader: v
          })} extra={extra} />
              <label>
                Email width, px
                <input type="number" min="320" max="900" value={m.width ?? 600} onChange={e => update({
              ...m,
              width: Math.max(320, Math.min(900, Number(e.target.value)))
            })} />
              </label>
              {["bg", "paper"].map((k, j) => <label key={k}>
                  {j ? "Email color" : "Page color"}
                  <input type="color" value={m[k]} onChange={e => update({
              ...m,
              [k]: e.target.value
            })} />
                </label>)}
              <label>
                Test address
                <input type="email" value={email} onChange={e => A(e.target.value)} />
              </label>
              <button disabled={busy} onClick={test}>
                Simulate test send
              </button>
              <hr />
              <button onClick={() => tpl(0)}>Clear canvas</button>
            </> : !b ? <p>Add your first element.</p> : <>
              <h3>
                {cell >= 0 && b.cells ? "Column " + (cell + 1) : names[b.type] || "Template section"}
              </h3>
              <div className="actions">
                <button onClick={() => move(ix, ix - 1)}>↑</button>
                <button onClick={() => move(ix, ix + 1)}>↓</button>
                <button onClick={() => {
              let bs = [...m.blocks];
              bs.splice(ix + 1, 0, {
                ...b,
                id: block(b.type).id
              });
              blocks(bs);
              I(ix + 1);
            }}>
                  Duplicate
                </button>
                <button onClick={() => {
              if (confirm("Delete the section?")) {
                blocks(m.blocks.filter((_, j) => j !== ix));
                I(Math.max(0, ix - 1));
                Cell(-1);
              }
            }}>
                  Delete
                </button>
              </div>
              {b.type === "layout" ? <LayoutForm b={b} set={put} path={path} select={Path} /> : b.cells ? <>
                  <label>
                    Column element
                    <select value={cell} onChange={e => Cell(Number(e.target.value))}>
                      <option value={-1}>Row settings</option>
                      {b.cells.map((x, j) => <option value={j} key={j}>
                          {j + 1}. {names[x.type]}
                        </option>)}
                    </select>
                  </label>
                  {cell >= 0 && b.cells[cell] && <>
                      <select aria-label="Element type" value={b.cells[cell].type} onChange={e => put({
                ...b,
                cells: b.cells.map((v, j) => j === cell ? block(e.target.value) : v)
              })}>
                        {["text", "button", "heading", "image", "panel"].map(k => <option key={k} value={k}>
                              {names[k]}
                            </option>)}
                      </select>
                      <Form b={b.cells[cell]} set={x => put({
                ...b,
                cells: b.cells.map((v, j) => j === cell ? x : v)
              })} extra={extra} />
                    </>}
                  {b.cells.length === 2 && <label>
                      Left column, %
                      <input type="range" min="10" max="90" value={b.split ?? 50} onChange={e => put({
                ...b,
                split: Number(e.target.value)
              })} />
                    </label>}
                  <label>
                    Gap, px
                    <input type="number" min="0" max="80" value={b.gap ?? 8} onChange={e => put({
                ...b,
                gap: Math.min(80, Math.max(0, +e.target.value))
              })} />
                  </label>
                  <label>
                    <span>
                      <input type="checkbox" checked={b.stack !== false} onChange={e => put({
                  ...b,
                  stack: e.target.checked
                })} />{" "}
                      Stack on phone
                    </span>
                  </label>
                </> : <Form b={b} extra={extra} set={put} />}
              <hr />
              <h3>Section</h3>
              <label>
                Background color
                <input type="color" value={b.fill || m.paper} onChange={e => put({
              ...b,
              fill: e.target.value
            })} />
              </label>
              <label>
                Background photo · HTTPS
                <input value={b.photo || ""} onChange={e => put({
              ...b,
              photo: e.target.value
            })} />
              </label>
              <button onClick={() => {
            selectDemoImage(({
              url
            }) => put({
              ...b,
              photo: url
            }));
          }}>
                Background from media library
              </button>
              <div className="padfields">
                {["top", "right", "bottom", "left"].map((k, j) => <label key={k}>
                    {["Top", "Right", "Bottom", "Left"][j]}
                    <input type="number" value={pads(b)[j]} onChange={e => put({
                ...b,
                [k]: Number(e.target.value)
              })} />
                  </label>)}
              </div>
            </>}
        </div>
      </div>
    </div>, document.body);
}
function inertPreview(raw) {
  const doc = inertDocument(compile(importMail(raw), "Email preview"));
  doc.content.querySelectorAll('a').forEach(a => a.removeAttribute('href'));
  return '<!doctype html>' + doc.innerHTML;
}
function RawTest({
  d,
  api
}) {
  let [email, A] = S("anna@example.invalid"),
    [msg, N] = S(""),
    [busy, B] = S(false);
  return <fieldset>
      <legend>HTML email test</legend>
      <label>
        Recipient address
        <input type="email" value={email} onChange={e => A(e.target.value)} />
      </label>
      <button disabled={busy || !email.trim()} onClick={async () => {
      B(true);
      try {
        await api("test_mail", {
          id: 0,
          email,
          subject: d.subject,
          body: d.body
        });
        N("Test completed in the browser. The email was not sent.");
      } catch (e) {
        N(e.message);
      } finally {
        B(false);
      }
    }}>
        Simulate test send
      </button>
      <p role="status">{msg}</p>
    </fieldset>;
}
export default function Letter({
  d,
  patch,
  api,
  formId
}) {
  let [open, O] = S(false),
    [draft, Draft] = S(null);
  let [rev, R] = S(0),
    [library, L] = S([]),
    [err, Err] = S("");
  useEffect(() => {
    let active = true;
    api("letter_templates").then(x => {
      if (active) L(x);
    }).catch(e => {
      if (active) Err(e.message);
    });
    return () => {
      active = false;
    };
  }, []);
  async function remember(v) {
    const x = await api("letter_template_save", v);
    L(old => [x, ...old]);
  }
  function swap(v) {
    Draft(v);
    R(n => n + 1);
    O(true);
  }
  let end = () => {
    O(false);
    Draft(null);
  };
  return <>
      <Templates library={library} apply={swap} />
      {err && <p role="status">{err}</p>}
      <p>
        <button className="primary" onClick={() => O(true)}>
          Open email builder
        </button>
      </p>
      {open && <Studio key={rev} swap={swap} {...{
      d,
      patch,
      api,
      formId,
      library,
      remember
    }} initial={draft} close={end} />}{" "}
      {d.design ? <>
          <b>{d.subject}</b>
          <p>
            {d.design.tpl != null ? "Editable template" : `Visual layout · ${d.design.blocks.length} blocks`}
          </p>
          <details>
            <summary>Compiled HTML</summary>
            <textarea readOnly rows="8" value={d.body} />
          </details>
          {d.previousHtml && <button onClick={() => {
        if (confirm("Restore the email from before the builder?")) patch({
          body: d.previousHtml,
          subject: d.previousSubject,
          design: null,
          previousHtml: null
        });
      }}>
              Restore previous email
            </button>}
        </> : <>
          <label>
            Subject
            <input value={d.subject} onChange={e => patch({
          subject: e.target.value
        })} />
          </label>
          <label>
            HTML + CSS
            <textarea rows="12" value={d.body} onChange={e => patch({
          body: e.target.value
        })} />
          </label>
          <details>
            <summary>Preview HTML</summary>
            <iframe sandbox="" style={{
          pointerEvents: "none"
        }} tabIndex={-1} title="Preview HTML" srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src &#39;self&#39;">' + inertPreview(d.body)} />
          </details>
          <RawTest d={d} api={api} />
        </>}
    </>;
}