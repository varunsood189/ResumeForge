/** Trigger a browser download of a PDF from a data:application/pdf;base64,... URL */
export function downloadPdfFromDataUrl(
  dataUrl: string,
  filename: string
): void {
  const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const DEFAULT_PDF_DOWNLOAD_NAME = "Resume_varun_sood.pdf";

export function getPdfFilename(_mainTexFile?: string): string {
  return DEFAULT_PDF_DOWNLOAD_NAME;
}
