// Chhota kaagaz (thermal roll) seedhe browser se chhaapna. PDF nahi: Hindi akshar sahi, aur print box turant.
// Page ki lambai = content ki lambai (roll par khaali kaagaz nahi nikalta).

const PX_PER_MM = 96 / 25.4;
const FEED_MM = 6; // ant mein thoda kaagaz (phaadne ki jagah)
let lastFrame = null;

const openFrame = (widthMm) => {
  lastFrame?.remove();
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:0;top:0;width:${widthMm}mm;height:0;border:0;opacity:0;pointer-events:none`;
  document.body.appendChild(frame);
  lastFrame = frame; // agle print par hatta hai (print chalte hue hatane se kuch browser ruk jate hain)
  return frame.contentWindow;
};

/**
 * load(): Promise<html> (poora document). widthMm = roll ki chaudai.
 * Computer: chhupa frame -> isi page par print box. Phone: naya tab (mobile browser frame ke bajay poora page chhaapte hain);
 * tab click ke waqt hi khulta hai (popup blocker), isliye await se pehle.
 */
export async function printHtml(load, { widthMm }) {
  const tab = window.matchMedia("(pointer: coarse)").matches ? window.open("", "_blank") : null;
  try {
    const html = await load();
    const win = tab || openFrame(widthMm);
    const doc = win.document;
    doc.open();
    doc.write(html);
    doc.close();
    const heightMm = Math.ceil(doc.body.getBoundingClientRect().height / PX_PER_MM) + FEED_MM;
    const page = doc.createElement("style");
    page.textContent = `@page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }`;
    doc.head.appendChild(page);
    win.focus();
    win.print();
  } catch (err) {
    tab?.close();
    throw err;
  }
}
