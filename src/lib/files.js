// Backend se aayi file (PDF) dikhana / download karna. Invoice, receipt... sab isi se.

/**
 * mode "print": naye tab mein (browser ke PDF viewer se print). Tab click ke waqt hi khulta hai
 * (popup blocker), file aane par usme dikhti hai; tab na khule to download.
 * mode "download": file save.
 *   await openFile(() => api.blob("/invoices/5/pdf"), { mode: "print", filename: "INV-26-27-00005.pdf" })
 */
export async function openFile(fetchBlob, { mode = "download", filename = "file.pdf" } = {}) {
  const tab = mode === "print" ? window.open("", "_blank") : null;
  try {
    const url = URL.createObjectURL(await fetchBlob());
    if (tab) {
      tab.location.href = url;
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}
