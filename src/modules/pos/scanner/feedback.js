// Scan ki awaaz + kampan: cashier ko screen dekhne ki zaroorat na pade. Awaaz band / na ho to chup.
let ctx;
export const scanFeedback = (ok) => {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const length = ok ? 0.09 : 0.3;
    osc.type = ok ? "sine" : "square";
    osc.frequency.value = ok ? 1480 : 220;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + length);
  } catch {
    // awaaz zaroori nahi
  }
  navigator.vibrate?.(ok ? 60 : [80, 60, 80]);
};
