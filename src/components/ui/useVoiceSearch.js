"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Bolkar khoj: browser ki apni aawaz pehchaan (Web Speech API). Muft, koi key / library nahi.
// Aawaz browser ki company (Chrome: Google, Safari: Apple) text banati hai; hamare server par sirf text aata hai.

const recognizer = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const never = () => () => {};
const ERRORS = { "not-allowed": "denied", "service-not-allowed": "denied", "audio-capture": "noMic", "no-speech": "noSpeech", network: "network" };

/** Browser mein suvidha hai? (Firefox mein nahi: wahan mic dikhta hi nahi) */
export const useVoiceSupported = () => useSyncExternalStore(never, () => Boolean(recognizer()), () => false);

/**
 * const voice = useVoiceSearch({ lang: "hi-IN", onResult: (text) => ... });
 * voice.state: null | { listening, text, error }   error: denied | noMic | noSpeech | network | failed
 */
export default function useVoiceSearch({ lang, onResult }) {
  const [state, setState] = useState(null);
  const current = useRef(null);

  const stop = useCallback(() => {
    const rec = current.current;
    current.current = null; // iske baad ke events andekhe
    rec?.abort();
    setState(null);
  }, []);

  useEffect(() => () => current.current?.abort(), []); // page badla: mic band

  const start = () => {
    current.current?.abort();
    const rec = new (recognizer())();
    current.current = rec;
    const mine = () => current.current === rec;
    let text = "";
    let error = null;
    rec.lang = lang;
    rec.interimResults = true; // bolte-bolte shabd dikhein
    rec.onresult = (e) => {
      if (!mine()) return;
      text = Array.from(e.results, (r) => r[0].transcript).join(" ").trim();
      setState({ listening: true, text });
    };
    rec.onerror = (e) => {
      error = ERRORS[e.error] || "failed";
    };
    // Chup hote hi browser khud rokta hai: yahin faisla
    rec.onend = () => {
      if (!mine()) return;
      current.current = null;
      if (text) {
        setState(null);
        onResult(text.slice(0, 100)); // backend ki seema
      } else setState({ listening: false, text: "", error: error || "noSpeech" });
    };
    setState({ listening: true, text: "" });
    try {
      rec.start();
    } catch {
      current.current = null;
      setState({ listening: false, text: "", error: "failed" });
    }
  };

  return { state, start, stop };
}
