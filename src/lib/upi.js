// "@" seedha: kuch UPI app %40 nahi samajhte
/** UPI payment ka link: phone par GPay / PhonePe kholta hai, QR mein yahi likha hota hai. amount 0 / khaali = app mein khud bharein */
export const upiLink = ({ upiId, name, amount, note }) => {
  const q = { pa: upiId, pn: name, ...(amount > 0 ? { am: Number(amount).toFixed(2) } : {}), cu: "INR", ...(note ? { tn: note.slice(0, 50) } : {}) };
  return `upi://pay?${Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v).replace("%40", "@")}`).join("&")}`;
};
