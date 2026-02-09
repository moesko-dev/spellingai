function button(label, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ga-btn";
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

export function createPopoverHost() {
  const host = document.createElement("div");
  host.id = "ga-shadow-host";
  const root = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    .ga-popover{position:fixed;z-index:2147483647;background:#1f2937;color:#fff;padding:10px;border-radius:8px;width:280px;box-shadow:0 10px 30px rgba(0,0,0,.2);font:12px/1.4 system-ui}
    .ga-title{font-weight:700;margin-bottom:4px}
    .ga-sub{opacity:.85;margin-bottom:6px}
    .ga-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    .ga-btn{border:none;background:#fff;color:#111;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:12px}
    .ga-btn.secondary{background:#374151;color:#fff}
    .ga-suggestion{font-weight:700;color:#a7f3d0}
  `;
  root.appendChild(style);

  const container = document.createElement("div");
  root.appendChild(container);
  document.documentElement.appendChild(host);

  return {
    show({ x, y, issue, onApply, onIgnore, onAddToDictionary }) {
      container.textContent = "";
      const card = document.createElement("div");
      card.className = "ga-popover";
      card.style.left = `${x}px`;
      card.style.top = `${y}px`;

      const title = document.createElement("div");
      title.className = "ga-title";
      title.textContent = issue.shortMessage || issue.category;
      card.appendChild(title);

      const type = document.createElement("div");
      type.className = "ga-sub";
      type.textContent = `Type: ${issue.category}`;
      card.appendChild(type);

      const msg = document.createElement("div");
      msg.textContent = issue.message;
      card.appendChild(msg);

      if (issue.replacements?.length) {
        const sug = document.createElement("div");
        sug.className = "ga-suggestion";
        sug.textContent = `Suggestie: ${issue.replacements[0].value}`;
        card.appendChild(sug);
      }

      const exp = document.createElement("div");
      exp.className = "ga-sub";
      exp.textContent = issue.explanation || "";
      card.appendChild(exp);

      const actions = document.createElement("div");
      actions.className = "ga-actions";
      actions.appendChild(button("Apply", onApply));
      actions.appendChild(button("Ignore", onIgnore));
      const addBtn = button("Add to dictionary", onAddToDictionary);
      addBtn.classList.add("secondary");
      actions.appendChild(addBtn);
      card.appendChild(actions);

      container.appendChild(card);
    },
    close() {
      container.textContent = "";
    }
  };
}
