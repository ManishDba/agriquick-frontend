"use client";

import { createContext, useContext } from "react";

// Dashboard header ki jagahein: page ka heading (baayen) + page ke buttons (profile se pehle).
// PageHeader inme portal karta hai (React context / state page ki hi rehti hai).
// setBack: page ka apna "wapas" (BackLink) header ke back button mein (dohra back nahi).
// Shell ke bahar (jaise login) context null: PageHeader page mein hi dikhta hai.
const PageSlotsContext = createContext(null);

export const PageSlotsProvider = PageSlotsContext.Provider;
export const usePageSlots = () => useContext(PageSlotsContext);
