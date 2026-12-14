// Suchna ka text user ki bhasha mein:
//   1) backend ka bana text (content[locale]) - admin ke templates isi mein
//   2) purani suchna: notifications.types.<type>(.<status>).<part> anuvaad
//   3) backend ka title / body
export const notificationText = (n, part, { t, locale }) => {
  const own = n.content?.[locale]?.[part] ?? n.content?.en?.[part];
  if (own) return own;
  const reasonKey = n.data?.reason ? `notifications.reason.${n.data.reason}` : null;
  const reason = reasonKey && t(reasonKey) !== reasonKey ? t(reasonKey) : n.data?.reason || "";
  const params = { ...n.data, reason };
  const keys = [n.data?.status ? `notifications.types.${n.type}.${n.data.status}.${part}` : null, `notifications.types.${n.type}.${part}`].filter(Boolean);
  for (const key of keys) {
    const value = t(key, params);
    if (value !== key && typeof value === "string") return value;
  }
  return part === "title" ? n.title : n.body;
};
