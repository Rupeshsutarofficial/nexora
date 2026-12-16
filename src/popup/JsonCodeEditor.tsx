import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function highlightLine(line: string): string {
  const safe = escapeHtml(line);
  return safe
    .replace(/"([^"\\]|\\.)*"\s*:/g, (m) => `<span class="nx-json-key">${m.slice(0, -1)}</span>:`)
    .replace(/:\s*"([^"\\]|\\.)*"/g, (m) => `: <span class="nx-json-str">${m.slice(2)}</span>`)
    .replace(/:\s*(-?\d+(?:\.\d+)?)/g, ': <span class="nx-json-num">$1</span>')
    .replace(/:\s*(true|false)/g, ': <span class="nx-json-bool">$1</span>');
}

export function validateJsonText(text: string): { valid: boolean; error?: string } {
  const trimmed = text.trim();
  if (!trimmed) {
    return { valid: false, error: "Empty" };
  }
  try {
    JSON.parse(trimmed);
    return { valid: true };
  } catch (e) {
    return { valid: false, error: e instanceof Error ? e.message : "Invalid JSON" };
  }
}

export function formatJsonText(text: string): string {
  const parsed = JSON.parse(text.trim());
  return JSON.stringify(parsed, null, 2);
}

export async function readClipboardText(): Promise<string | null> {
  try {
    if (navigator.clipboard?.readText) {
      return await navigator.clipboard.readText();
    }
  } catch {
    return null;
  }
  return null;
}

export async function copyJsonToClipboard(text: string): Promise<boolean> {
  if (!text) {
    return false;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "true");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface JsonCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  activeLine?: number;
  wordWrap?: boolean;
}

export function JsonCodeEditor({ value, onChange, activeLine, wordWrap = false }: JsonCodeEditorProps) {
  const lines = useMemo(() => value.split("\n"), [value]);
  const scrollPortRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const pre = highlightRef.current;
    const ta = inputRef.current;
    if (!pre || !ta) {
      return;
    }
    const contentHeight = Math.max(pre.scrollHeight, scrollPortRef.current?.clientHeight ?? 0);
    const contentWidth = Math.max(pre.scrollWidth, scrollPortRef.current?.clientWidth ?? 0);
    ta.style.height = `${contentHeight}px`;
    ta.style.width = wordWrap ? "100%" : `${contentWidth}px`;
  }, [value, lines.length, wordWrap]);

  useEffect(() => {
    const ta = inputRef.current;
    const port = scrollPortRef.current;
    if (!ta || !port) {
      return undefined;
    }
    const onWheel = (e: WheelEvent) => {
      port.scrollTop += e.deltaY;
      if (gutterRef.current) {
        gutterRef.current.scrollTop = port.scrollTop;
      }
      e.preventDefault();
    };
    ta.addEventListener("wheel", onWheel, { passive: false });
    return () => ta.removeEventListener("wheel", onWheel);
  }, []);

  function handleScrollPort(e: React.UIEvent<HTMLDivElement>) {
    const top = e.currentTarget.scrollTop;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = top;
    }
  }

  function syncScrollToCaret() {
    const ta = inputRef.current;
    const port = scrollPortRef.current;
    if (!ta || !port) {
      return;
    }
    const lineHeight = 11 * 1.45;
    const pad = 10;
    const before = ta.value.slice(0, ta.selectionStart);
    const line = before.split("\n").length;
    const caretY = pad + (line - 1) * lineHeight;
    const viewTop = port.scrollTop;
    const viewBottom = viewTop + port.clientHeight;
    if (caretY < viewTop + pad) {
      port.scrollTop = Math.max(0, caretY - pad);
    } else if (caretY + lineHeight > viewBottom - pad) {
      port.scrollTop = caretY + lineHeight - port.clientHeight + pad;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = port.scrollTop;
    }
  }

  return (
    <div className={`nx-json-editor${wordWrap ? " is-wrapped" : ""}`}>
      <div ref={gutterRef} className="nx-json-gutter" aria-hidden>
        {lines.map((_, i) => (
          <span key={i} className={`nx-json-ln ${activeLine === i + 1 ? "is-error-line" : ""} ${activeLine === i + 1 ? "is-active" : ""}`}>
            {i + 1}
          </span>
        ))}
      </div>
      <div className="nx-json-code-wrap">
        <div ref={scrollPortRef} className="nx-json-scroll-port" onScroll={handleScrollPort}>
          <div className="nx-json-scroll-inner">
            <pre ref={highlightRef} className="nx-json-highlight" aria-hidden>
              {lines.map((line, i) => (
                <div
                  key={i}
                  className={`nx-json-code-line ${activeLine === i + 1 ? "is-error-line" : ""} ${activeLine === i + 1 ? "is-active" : ""}`}
                  dangerouslySetInnerHTML={{ __html: highlightLine(line) || " " }}
                />
              ))}
            </pre>
            <textarea
              ref={inputRef}
              className="nx-json-input"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyUp={syncScrollToCaret}
              onClick={syncScrollToCaret}
              onSelect={syncScrollToCaret}
              spellCheck={false}
              wrap={wordWrap ? "soft" : "off"}
              aria-label="Property JSON"
            />
          </div>
        </div>
      </div>
    </div>
  );
}