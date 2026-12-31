import { type RefObject, useEffect, useState } from "react";

export type CameraState = "starting" | "on" | "blocked" | "missing" | "busy" | "failed";

/** Shows the back camera in the video element, and lets go of it when the page is left. */
export function useCamera(video: RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<CameraState>("starting");
  const [attempt, setAttempt] = useState(0);
  const isPageVisible = usePageVisible();

  useEffect(() => {
    // Phones switch the camera off in the background, and often do not switch it on again.
    if (!isPageVisible) return;
    let stream: MediaStream | undefined;
    let isLeft = false;

    async function start() {
      setState("starting");
      try {
        stream = await openCamera();
        if (isLeft) return stop(stream);
        for (const track of stream.getTracks()) {
          // For example when someone pulls out the camera or takes the permission back.
          track.addEventListener("ended", () => setState("failed"));
        }
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        if (!isLeft) setState("on");
      } catch (error) {
        stop(stream);
        if (!isLeft) setState(describeProblem(error));
      }
    }

    start();
    return () => {
      isLeft = true;
      stop(stream);
    };
  }, [video, isPageVisible, attempt]);

  return { state, retry: () => setAttempt((count) => count + 1) };
}

async function openCamera(): Promise<MediaStream> {
  // Browsers hide the camera completely on addresses without https.
  if (!navigator.mediaDevices) throw new DOMException("No camera here", "NotFoundError");
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
  });
}

function stop(stream: MediaStream | undefined) {
  for (const track of stream?.getTracks() ?? []) track.stop();
}

function describeProblem(error: unknown): CameraState {
  switch (error instanceof DOMException && error.name) {
    case "NotAllowedError":
      return "blocked";
    case "NotFoundError":
      return "missing";
    case "NotReadableError":
      return "busy";
    default:
      return "failed";
  }
}

function usePageVisible(): boolean {
  const [isVisible, setIsVisible] = useState(true);
  useEffect(() => {
    const update = () => setIsVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return isVisible;
}
