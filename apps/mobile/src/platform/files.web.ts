/**
 * RN Web review runtime: files are picked with a hidden <input type="file"> and saved as
 * downloads. The last export is kept on `window.__odomarkLastExport` for browser tests.
 */

export interface PickedFile {
  name: string;
  text: string;
}

declare global {
  interface Window {
    __odomarkLastExport?: { name: string; mimeType: string; content: string };
  }
}

export function pickTextFile(kind: "csv" | "json"): Promise<PickedFile | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = kind === "json" ? ".json,application/json" : ".csv,text/csv,text/plain";
    input.setAttribute("data-testid", `file-input-${kind}`);
    input.style.display = "none";
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return resolve(null);
      void file.text().then((text) => resolve({ name: file.name, text }));
    });
    input.addEventListener("cancel", () => {
      input.remove();
      resolve(null);
    });
    document.body.appendChild(input);
    input.click();
  });
}

function download(name: string, content: string, mimeType: string): void {
  window.__odomarkLastExport = { name, mimeType, content };
  const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export async function shareTextFile(name: string, content: string, mimeType: string, _dialogTitle: string): Promise<boolean> {
  download(name, content, mimeType);
  return true;
}

/** Web has no PDF renderer here: the report HTML is saved so it can be printed from the browser. */
export async function sharePdfFromHtml(name: string, html: string, _dialogTitle: string): Promise<boolean> {
  download(name.replace(/\.pdf$/, ".html"), html, "text/html");
  return true;
}
