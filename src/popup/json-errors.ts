export function getJsonParseError(text: string): { line: number; message: string } | null {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }
  try {
    JSON.parse(trimmed);
    return null;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    let line = 1;
    const posMatch = message.match(/position\s+(\d+)/i);
    if (posMatch) {
      const pos = Number(posMatch[1]);
      if (Number.isFinite(pos)) {
        line = trimmed.slice(0, pos).split("\n").length;
      }
    } else {
      const lineMatch = message.match(/line\s+(\d+)/i);
      if (lineMatch) {
        line = Number(lineMatch[1]) || 1;
      }
    }
    return { line, message: humanizeJsonError(message) };
  }
}

function humanizeJsonError(message: string): string {
  if (message.includes("Unexpected token")) {
    return message.replace(/^JSON\.parse: /, "").replace(/^Unexpected token/, "Unexpected token");
  }
  return message.replace(/^JSON\.parse: /, "");
}