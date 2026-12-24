"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createDecoder } from "../scanner/decoder";
import { createScanGate } from "../scanner/scanGate";

const FRAME_MS = 120;

/** getUserMedia ki galti -> pos.camera.problem.<key> */
export const cameraProblem = (err) => {
  if (["NotAllowedError", "SecurityError", "PermissionDeniedError"].includes(err?.name)) return "denied";
  if (["NotFoundError", "DevicesNotFoundError", "OverconstrainedError"].includes(err?.name)) return "missing";
  if (["NotReadableError", "AbortError", "TrackStartError"].includes(err?.name)) return "busy";
  return "failed";
};

/**
 * Peeche ka camera + lagataar barcode padhna. Component lage tab tak chalu; hatte hi camera band (light bujh jaati hai).
 * Lautata hai { videoRef, status: "starting" | "ready" | "denied" | "missing" | "busy" | "insecure" | "failed", retry, torch }
 */
export function useBarcodeCamera(onCode) {
  const videoRef = useRef(null);
  const trackRef = useRef(null);
  const [status, setStatus] = useState("starting");
  const [attempt, setAttempt] = useState(0);
  const [torch, setTorch] = useState({ available: false, on: false });
  const emit = useEffectEvent((code) => onCode(code));

  useEffect(() => {
    let stopped = false;
    let stream = null;
    let timer = null;
    const stop = () => {
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      trackRef.current = null;
    };

    const run = async () => {
      // Camera sirf https (ya localhost) par milta hai
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("No camera API"), { problem: "insecure" });
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (stopped) return stop(); // ijazat dete-dete band kar diya
      const [track] = stream.getVideoTracks();
      trackRef.current = track;
      track.addEventListener("ended", () => !stopped && setStatus("busy")); // doosri app ne camera le liya / ijazat hata li
      const video = videoRef.current;
      video.srcObject = stream;
      const [decode] = await Promise.all([createDecoder(), video.play()]);
      if (stopped) return stop();
      setTorch({ available: Boolean(track.getCapabilities?.().torch), on: false });
      setStatus("ready");

      const gate = createScanGate();
      const tick = async () => {
        const code = document.hidden || video.readyState < 2 ? null : await decode(video).catch(() => null);
        if (stopped) return;
        const fresh = gate(code, performance.now());
        if (fresh) emit(fresh);
        timer = setTimeout(tick, FRAME_MS);
      };
      tick();
      return undefined;
    };

    run().catch((err) => {
      stop();
      if (!stopped) setStatus(err.problem || cameraProblem(err));
    });
    return () => {
      stopped = true;
      stop();
    };
  }, [attempt]);

  const retry = () => {
    setStatus("starting");
    setAttempt((n) => n + 1);
  };
  const toggleTorch = async () => {
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ torch: !torch.on }] });
      setTorch((x) => ({ ...x, on: !x.on }));
    } catch {
      setTorch({ available: false, on: false });
    }
  };
  return { videoRef, status, retry, torch, toggleTorch };
}
