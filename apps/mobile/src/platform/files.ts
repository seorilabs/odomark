import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { beforeSystemUi } from "./runtime";

export interface PickedFile {
  name: string;
  text: string;
}

/** Let the user choose a CSV or JSON file. Returns null when they cancel. */
export async function pickTextFile(kind: "csv" | "json"): Promise<PickedFile | null> {
  beforeSystemUi();
  const result = await DocumentPicker.getDocumentAsync({
    type: kind === "json" ? ["application/json", "text/plain", "*/*"] : ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel", "*/*"],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const text = await new File(asset.uri).text();
  return { name: asset.name, text };
}

/** Write a text file to the cache and open the system share sheet for it. */
export async function shareTextFile(name: string, content: string, mimeType: string, dialogTitle: string): Promise<boolean> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  if (!(await Sharing.isAvailableAsync())) return false;
  beforeSystemUi();
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle, UTI: mimeType === "application/json" ? "public.json" : "public.comma-separated-values-text" });
  return true;
}

/** Render HTML to a PDF file and share it. */
export async function sharePdfFromHtml(name: string, html: string, dialogTitle: string): Promise<boolean> {
  const { uri } = await Print.printToFileAsync({ html });
  const target = new File(Paths.cache, name);
  if (target.exists) target.delete();
  new File(uri).move(target);
  if (!(await Sharing.isAvailableAsync())) return false;
  beforeSystemUi();
  await Sharing.shareAsync(target.uri, { mimeType: "application/pdf", dialogTitle, UTI: "com.adobe.pdf" });
  return true;
}
