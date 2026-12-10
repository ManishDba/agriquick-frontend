// App ki bhashayein. Nayi bhasha = yahan jodo + har module ki dictionary mein uski key.
export const LOCALES = [
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिंदी", short: "हिं" },
];

export const LOCALE_CODES = LOCALES.map((l) => l.code);

// .env.local: NEXT_PUBLIC_DEFAULT_LOCALE=hi  (default: en)
export const DEFAULT_LOCALE = LOCALE_CODES.includes(process.env.NEXT_PUBLIC_DEFAULT_LOCALE)
  ? process.env.NEXT_PUBLIC_DEFAULT_LOCALE
  : "en";
