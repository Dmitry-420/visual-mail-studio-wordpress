import { selectDemoImage } from "./demo-env.mjs";
import React from "react";
import { root, treeHTML, allowedURL } from "./layout.mjs";
export function LayoutView({
  b,
  choose
}) {
  return <div className="layoutview" onClick={e => {
    e.preventDefault();
    e.stopPropagation();
    let n = e.target.closest("[data-path]");
    choose(n?.dataset.path || "");
  }} dangerouslySetInnerHTML={{
    __html: '<table role="presentation" style="width:100%;border-spacing:0"><tbody><tr>' + treeHTML(root(b), "", true) + "</tr></tbody></table>"
  }} />;
}
export function LayoutForm({
  b,
  set,
  path,
  select
}) {
  let parts = String(path || "").split(".").filter(Boolean).map(Number),
    get = (node, ps) => ps.reduce((v, i) => v?.c?.[i], node),
    n = get(b.node, parts) || b.node;
  function change(fn) {
    let node = structuredClone(b.node);
    fn(get(node, parts) || node);
    set({
      ...b,
      node
    });
  }
  function prop(k, label, type = "text") {
    return <label>
        {label}
        <input type={type} value={n.a[k] || (type === "color" ? "#ffffff" : "")} onChange={e => change(v => {
        v.a[k] = e.target.value;
        if (k === "bgcolor") {
          v.a.style = (v.a.style || "") + ";background-color:" + e.target.value;
        }
      })} />
      </label>;
  }
  let lists = [];
  function walk(node, p) {
    if (typeof node === "string") return;
    if (node.t === "img" || node.t === "a" || node.t === "td" || node.c.some(x => typeof x === "string" && x.trim())) lists.push([p, node.t + " · " + (node.a.alt || node.c.filter(x => typeof x === "string").join(" ").trim() || "cell").slice(0, 42)]);
    node.c.forEach((x, i) => walk(x, p + "." + i));
  }
  walk(b.node, "");
  return <>
      <label>
        Section element
        <select value={path || ""} onChange={e => select(e.target.value)}>
          {lists.map(([p, v]) => <option key={p} value={p}>
              {v}
            </option>)}
        </select>
      </label>
      {n.c.map((x, i) => typeof x === "string" && x.trim() ? <label key={i}>
            Text
            <textarea value={x} onChange={e => change(v => v.c[i] = e.target.value)} />
          </label> : null)}
      {n.t === "img" && <>
          {prop("src", "Image URL")}
          {prop("alt", "Image description")}
          <button onClick={() => {
        selectDemoImage(({
          url
        }) => change(v => v.a.src = url));
      }}>
            From media library
          </button>
        </>}
      {n.t === "a" && prop("href", "Link URL")}
      {parts.length > 0 && <>
          {prop("bgcolor", "Element background", "color")}
          <button onClick={() => {
        if (!confirm("Delete the selected element inside the section?")) return;
        let node = structuredClone(b.node);
        get(node, parts.slice(0, -1)).c.splice(parts.at(-1), 1);
        select("");
        set({
          ...b,
          node
        });
      }}>
            Delete element
          </button>
        </>}
    </>;
}