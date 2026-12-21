import { BarModelEditor } from "./editor.js";

function addResizeHandle(block, content, resize, drawing = false) {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "block-resize-handle";
  handle.title = "ลากขึ้นหรือลงเพื่อปรับความสูง";
  handle.setAttribute("aria-label", "ปรับความสูงของกล่องด้วยลูกศรขึ้นหรือลง");
  let drag;

  const setHeight = (height) => {
    block.height = Math.round(Math.max(drawing ? 64 : 44, Math.min(1600, height)));
    resize();
  };
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, y: event.clientY, height: content.getBoundingClientRect().height };
  });
  handle.addEventListener("pointermove", (event) => {
    if (drag?.id === event.pointerId) setHeight(drag.height + event.clientY - drag.y);
  });
  handle.addEventListener("lostpointercapture", (event) => {
    if (drag?.id === event.pointerId) drag = null;
  });
  handle.addEventListener("keydown", (event) => {
    const delta = { ArrowUp: -20, ArrowDown: 20 }[event.key];
    if (!delta) return;
    event.preventDefault();
    setHeight(content.getBoundingClientRect().height + delta);
  });
  block.node.append(handle);
}

export function createPageBuilder(root, onActivate, toolbar) {
  const blocks = [];
  let active;
  let clipboard = null;
  let tool = "select";
  let symbol = "+";
  let textTarget, chosenTextColor;
  let color = "#ff6b9d";

  function activate(block) {
    textTarget = null;
    if (active && active !== block) {
      active.editor.clearSelection();
      active.node.classList.remove("active-drawing");
    }
    active = block;
    active.node.classList.add("active-drawing");
    onActivate();
  }

  function add(type, value, focus = false, savedHeight, savedBorder = true, savedColor) {
    const node = document.createElement("section");
    node.className = "page-block";
    const controls = document.createElement("div");
    controls.className = "block-controls";
    const block = { node, type, height: Number.isFinite(savedHeight) ? Math.max(44, Math.min(1600, savedHeight)) : undefined };
    if (type === "text") {
      const borderButton = document.createElement("button");
      borderButton.type = "button";
      borderButton.textContent = "กรอบ";
      borderButton.setAttribute("aria-label", "กรอบข้อความ");
      const setBorder = (visible) => {
        block.border = visible;
        node.classList.toggle("text-block-bordered", visible);
        node.classList.toggle("text-block-borderless", !visible);
        borderButton.setAttribute("aria-pressed", String(visible));
      };
      setBorder(savedBorder);
      borderButton.addEventListener("click", () => setBorder(!block.border));
      controls.append(borderButton);
    }
    for (const [label, icon, change] of [["เลื่อนบล็อกขึ้น", "▲", -1], ["เลื่อนบล็อกลง", "▼", 1], ["ลบบล็อก", "×", 0]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = icon;
      button.setAttribute("aria-label", label);
      button.title = label;
      button.addEventListener("click", () => {
        const index = blocks.indexOf(block);
        if (!change) {
          if (block.editor?.objects.length || block.input?.value.trim()) {
            if (!confirm("ลบบล็อกนี้หรือไม่?")) return;
          }
          blocks.splice(index, 1);
          block.editor?.destroy();
          node.remove();
          if (active === block) {
            active = null;
            activate(blocks.find((item) => item.editor) || add("drawing", []));
          }
          return;
        }
        const other = blocks[index + change];
        if (!other) return;
        [blocks[index], blocks[index + change]] = [other, block];
        if (change < 0) other.node.before(node);
        else other.node.after(node);
        button.focus();
      });
      controls.append(button);
    }
    node.append(controls);
    root.append(node);
    blocks.push(block);
    if (type === "text" || type === "equation") {
      const input = document.createElement("textarea");
      input.placeholder = "เพิ่มข้อความ";
      input.setAttribute("aria-label", "ข้อความในใบงาน");
      if (type === "equation") {
        node.classList.add("equation-block");
        input.className = "equation-input";
        input.placeholder = "เขียนประโยคสัญลักษณ์";
        input.setAttribute("aria-label", "ประโยคสัญลักษณ์");
      }
      block.color = /^#[0-9a-f]{6}$/i.test(savedColor) ? savedColor : (focus && chosenTextColor) || "#23243c";
      input.style.color = block.color;
      input.onfocus = () => { textTarget = block; };
      input.value = value;
      input.rows = 1;
      const printText = document.createElement("div");
      printText.className = "block-print-text";
      const syncText = () => {
        printText.style.color = block.color;
        printText.textContent = input.value;
        input.style.height = "auto";
        input.style.height = Math.max(block.height || 0, input.scrollHeight + 2) + "px";
      };
      input.addEventListener("input", syncText);
      node.append(input, printText);
      syncText();
      block.input = input;
      addResizeHandle(block, input, syncText);
      if (focus) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else {
      const wrap = document.createElement("div");
      wrap.className = "canvas-wrap";
      const canvas = document.createElement("canvas");
      canvas.className = "drawing-canvas";
      canvas.tabIndex = 0;
      canvas.setAttribute("aria-label", "พื้นที่วาดบาร์");
      wrap.append(canvas);
      node.append(wrap);
      canvas.addEventListener("pointerdown", () => {
        if (document.activeElement === canvas) activate(block);
        else canvas.focus({ preventScroll: true });
      });
      canvas.addEventListener("focus", () => activate(block));
      block.editor = new BarModelEditor(canvas, wrap, block.height ?? 270);
      block.editor.loadObjects(value);
      block.editor.setTool(tool);
      block.editor.setPendingSymbol(symbol);
      block.editor.setColor(color);
      block.editor.onZoomChange = onActivate;
      if (toolbar) {
        controls.classList.add("bar-tools");
        const tools = document.createDocumentFragment();
        for (const name of ["select", "bar", "line", "text", "ink", "rubber"]) {
          const source = toolbar.querySelector('[data-tool="' + name + '"]');
          const key = document.createElement("button");
          key.type = "button";
          key.dataset.draw = name;
          key.textContent = source.querySelector("span").textContent;
          key.title = source.title;
          key.setAttribute("aria-pressed", String(tool === name));
          key.onclick = () => {
            canvas.focus({ preventScroll: true });
            source.click();
          };
          tools.append(key);
        }
        controls.prepend(tools);
      }
      addResizeHandle(block, canvas, () => block.editor.setMinimumHeight(block.height), true);
      if (focus) canvas.focus();
    }
    return block;
  }

  return {
    addEquation() {
      const heading = "ประโยคสัญลักษณ์ ";
      const equation = add("equation", heading, true);
      equation.input.setSelectionRange(heading.length, heading.length);
      add("text", "ตอบ ");
    },
    toggleTextBorder: () => active.editor.toggleSelectedTextBorder(),
    rotateBrace: () => active.editor.rotateSelectedBrace(),
    addPrefix: label => add("text", label + " ", true),
    addText: () => add("text", "", true),
    addDrawing: () => add("drawing", [], true),
    snapshot: () => ({ blocks: blocks.map(({ type, input, editor, height, border, color }) => ({ type, height, border, color, value: input ? input.value : editor.getObjects() })) }),
    restore(saved) {
      for (const block of blocks) block.editor?.destroy();
      blocks.length = 0;
      active = null;
      root.replaceChildren();
      if (Array.isArray(saved?.blocks)) {
        for (const block of saved.blocks) add(block.type, block.value, false, block.height, block.border, block.color);
      }
      if (!blocks.some((block) => block.editor)) add("drawing", Array.isArray(saved) ? saved : []);
      activate(blocks.find((block) => block.editor));
    },
    get scale() { return (active?.editor.scale ?? 1) * (active?.editor.view?.scale ?? 1); },
    setTool(value) {
      tool = value;
      root.querySelectorAll("[data-draw]").forEach(key =>
        key.setAttribute("aria-pressed", String(key.dataset.draw === value)));
      for (const block of blocks) block.editor?.setTool(value);
    },
    setPendingSymbol(value) {
      symbol = value;
      for (const block of blocks) block.editor?.setPendingSymbol(value);
    },
    setColor(value, applyText = false) {
      if (applyText) {
        chosenTextColor = value;
        if (textTarget?.node.isConnected) {
          textTarget.color = value;
          textTarget.input.style.color = value;
          textTarget.input.dispatchEvent(new Event("input",{bubbles:true}));
          return;
        }
      }
      color = value;
      for (const block of blocks) block.editor?.setColor(value);
    },
    copySelected() {
      const editor = active?.editor;
      if (!editor?.selectedId) return false;
      editor.copySelected();
      clipboard = editor.clipboard;
      return true;
    },
    pasteClipboard() {
      if (!active || !clipboard) return false;
      active.editor.clipboard = clipboard;
      active.editor.pasteClipboard();
      return true;
    },
    addStep: () => active.editor.addStep(),
    deleteSelected: () => active.editor.deleteSelected(),
    undo: () => active.editor.undo(),
    clearAll: () => active.editor.clearAll(),
    zoomBy: (delta) => active.editor.zoomBy(delta),
    setPrintMode(enabled) {
      for (const block of blocks) block.editor?.setPrintMode(enabled);
    },
    createExportCanvas(worksheet = false) {
      const output = document.createElement("canvas");
      const ctx = output.getContext("2d");
      const parts = blocks.map((block) => block.editor
        ? { image: block.editor.createExportCanvas(worksheet) }
        : { text: block.input.value, color:block.color, ruled: block.type === "equation", border: block.border });
      const width = Math.max(320, ...parts.map((part) => part.image?.width || 0));
      const font = worksheet ? "28px Sarabun, Tahoma, sans-serif" : "28px Kanit, Tahoma, sans-serif";
      ctx.font = font;
      let height = 0;
      for (const part of parts) {
        if (part.image) {
          height += part.image.height;
          continue;
        }
        part.lines = [];
        for (const paragraph of part.text.split("\n")) {
          let line = "";
          for (const character of paragraph) {
            if (line && ctx.measureText(line + character).width > width - 32) {
              part.lines.push(line);
              line = "";
            }
            line += character;
          }
          part.lines.push(line);
        }
        height += part.lines.length * 38 + 16;
      }
      output.width = width;
      output.height = height;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#23243c";
      ctx.font = font;
      let top = 0;
      for (const part of parts) {
        if (part.image) {
          ctx.drawImage(part.image, 0, top);
          top += part.image.height;
        } else {
          if (part.border) {
            ctx.strokeStyle = "#444";
            ctx.strokeRect(4, top + 4, width - 8, part.lines.length * 38 + 8);
          }
          for (const line of part.lines) {
            if (part.ruled) {
              ctx.fillStyle = "#c5cfe0";
              ctx.fillRect(16, top + 36, width - 32, 1);
              ctx.fillStyle = "#23243c";
            }
            ctx.fillStyle = part.color;
            ctx.fillText(line, 16, top + 32);
            top += 38;
          }
          top += 16;
        }
      }
      return output;
    },
  };
}
