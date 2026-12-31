"use client";

import { Button, Spinner } from "@occasio/ui";
import { CameraOff } from "lucide-react";
import decodeQR from "qr/decode.js";
import { useEffect, useEffectEvent, useRef } from "react";
import { useLocale } from "@/locale/locale-provider";
import { type CameraState, useCamera } from "./use-camera";

const SCAN_EVERY_MS = 150;
/** Sharp enough for a QR code, and small enough for an old phone. */
const PICTURE_SIZE = 640;
/** How long the last ticket has to be out of sight before it counts again. */
const SAME_TICKET_PAUSE_MS = 1500;

interface TicketScannerProps {
  /** The ticket that was just handled. It is probably still in front of the camera. */
  lastCode: string | null;
  onScan: (text: string) => void;
}

export function TicketScanner({ lastCode, onScan }: TicketScannerProps) {
  const { messages } = useLocale();
  const texts = messages.gate;
  const video = useRef<HTMLVideoElement>(null);
  const { state, retry } = useCamera(video);
  const reportScan = useEffectEvent(onScan);

  useEffect(() => {
    if (state !== "on") return;
    const canvas = document.createElement("canvas");
    let ignoreLastUntil = Date.now() + SAME_TICKET_PAUSE_MS;

    const timer = setInterval(() => {
      const text = video.current && readQrCode(video.current, canvas);
      if (!text) return;
      if (text === lastCode && Date.now() < ignoreLastUntil) {
        ignoreLastUntil = Date.now() + SAME_TICKET_PAUSE_MS;
        return;
      }
      clearInterval(timer);
      reportScan(text);
    }, SCAN_EVERY_MS);
    return () => clearInterval(timer);
  }, [state, lastCode]);

  const problems: Partial<Record<CameraState, string>> = {
    blocked: texts.cameraBlocked,
    missing: texts.cameraMissing,
    busy: texts.cameraBusy,
    failed: texts.cameraFailed,
  };
  const problem = problems[state];

  return (
    <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
      <video
        ref={video}
        muted
        playsInline
        aria-label={texts.scan}
        className={state === "on" ? "size-full object-cover" : "invisible size-full"}
      />
      {state === "on" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[15%] rounded-2xl border-4 border-white/80"
        />
      )}
      {state === "starting" && (
        <p
          role="status"
          className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-sm text-muted-foreground"
        >
          <Spinner className="size-6" />
          {texts.cameraStarting}
        </p>
      )}
      {problem && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 p-6 text-center">
          <CameraOff aria-hidden="true" className="size-10 stroke-1 text-muted-foreground" />
          <p role="alert" className="text-sm text-balance">
            {problem}
          </p>
          <Button variant="outline" onClick={retry}>
            {messages.common.tryAgain}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Reads the square in the middle of the picture, which is the part people see. */
function readQrCode(video: HTMLVideoElement, canvas: HTMLCanvasElement): string | null {
  const side = Math.min(video.videoWidth, video.videoHeight);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (side === 0 || !context) return null;
  canvas.width = PICTURE_SIZE;
  canvas.height = PICTURE_SIZE;
  const left = (video.videoWidth - side) / 2;
  const top = (video.videoHeight - side) / 2;
  context.drawImage(video, left, top, side, side, 0, 0, PICTURE_SIZE, PICTURE_SIZE);
  try {
    return decodeQR(context.getImageData(0, 0, PICTURE_SIZE, PICTURE_SIZE));
  } catch {
    // The package's way of saying that there is no readable code in this picture.
    return null;
  }
}
