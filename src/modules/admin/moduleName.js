// Module ka naam app ki bhasha mein. Naye module ka anuvaad na likha ho to bhi saaf naam dikhe: "loyalty_points" -> "Loyalty points"
export const moduleName = (t, name) => {
  const key = `admin.moduleName.${name}`;
  const text = t(key);
  if (text !== key) return text;
  const plain = name.replace(/[_-]+/g, " ");
  return plain.charAt(0).toUpperCase() + plain.slice(1);
};

/** Module kya karta hai (anuvaad na ho to khaali) */
export const moduleAbout = (t, name) => {
  const key = `admin.shopModules.about.${name}`;
  const text = t(key);
  return text === key ? "" : text;
};
