"use client";

import { useCallback, useEffect, useState } from "react";

// Resend OTP ka countdown. start(seconds) se shuru, 0 par ruk jata hai.
export default function useCountdown(initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const id = setTimeout(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const start = useCallback((value) => setSeconds(Math.max(0, Math.ceil(value || 0))), []);

  return [seconds, start];
}
