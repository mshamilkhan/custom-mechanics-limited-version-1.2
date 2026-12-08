import { useEffect, useState } from "react";
import { imageSrcSet, imageUrl, isCloudinary } from "../../lib/inventory.js";

const MAX_TRIES = 10;
const RETRY_MS = 3500;

/*
  Cloudinary needs a few seconds the first time it removes a background
  (it answers 423 meanwhile). While that happens we show the original
  photo, keep checking quietly, and swap to the cut-out once it's ready.
  If removal never succeeds, the original photo simply stays.
*/
export default function BikeImage({ bike, width = 1000, sizes, className = "", alt, onStateChange, ...rest }) {
  const wantsCutout = !!bike.removeBg && isCloudinary(bike.image);
  const cutoutSrc = imageUrl(bike, width);
  const photoSrc = wantsCutout ? imageUrl({ ...bike, removeBg: false }, width) : cutoutSrc;

  // phase: "direct" → try the cut-out straight away (usually cached)
  //        "processing" → show the photo while Cloudinary works
  //        "ready" / "fallback"
  const [state, setState] = useState({ src: cutoutSrc, phase: "direct" });
  const phase = state.src === cutoutSrc ? state.phase : "direct";

  useEffect(() => {
    if (!wantsCutout || phase !== "processing") return;
    let tries = 0;
    let timer;
    let alive = true;
    const probe = () => {
      const img = new Image();
      const url = `${cutoutSrc}${cutoutSrc.includes("?") ? "&" : "?"}r=${Date.now()}`;
      img.onload = () => alive && setState({ src: cutoutSrc, phase: "ready", url });
      img.onerror = () => {
        if (!alive) return;
        tries += 1;
        if (tries >= MAX_TRIES) setState({ src: cutoutSrc, phase: "fallback" });
        else timer = setTimeout(probe, RETRY_MS);
      };
      img.src = url;
    };
    timer = setTimeout(probe, RETRY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [wantsCutout, phase, cutoutSrc]);

  useEffect(() => {
    onStateChange?.(phase === "processing" ? "processing" : phase === "fallback" ? "fallback" : "ready");
  }, [phase, onStateChange]);

  const showPhoto = wantsCutout && (phase === "processing" || phase === "fallback");

  return (
    <img
      src={showPhoto ? photoSrc : phase === "ready" && state.url ? state.url : cutoutSrc}
      srcSet={sizes && !wantsCutout ? imageSrcSet(bike) : undefined}
      sizes={sizes && !wantsCutout ? sizes : undefined}
      alt={alt ?? `${bike.brand} ${bike.model}`}
      className={`${className} ${phase === "processing" ? "is-processing" : ""}`.trim()}
      onError={() => {
        if (wantsCutout && phase === "direct") setState({ src: cutoutSrc, phase: "processing" });
      }}
      draggable="false"
      decoding="async"
      {...rest}
    />
  );
}
