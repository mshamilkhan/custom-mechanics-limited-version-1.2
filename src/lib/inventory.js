import { useEffect, useState } from "react";
import seed from "../data/inventorySeed.js";

export const INVENTORY_URL = "/inventory/inventory.json";
export const WHATSAPP_NUMBER = "14417035053";

export const BRAND_RED = "#ff1414";

export const CATEGORIES = ["Scooter", "Maxi Scooter", "Underbone", "Motorcycle"];

export function fullName(bike) {
  return `${bike.brand} ${bike.model}`.trim();
}

export function quoteUrl(bike) {
  const label = [fullName(bike), bike.variant ? `(${bike.variant})` : ""]
    .filter(Boolean)
    .join(" ");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Custom Mechanics, I would like to get a quote for the ${label}.`
  )}`;
}

export function isCloudinary(url = "") {
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url);
}

/*
  Builds the image URL to show.
  Local images have a small copy (bike.thumb, ~480px) used for thumbnails and
  phones. Cloudinary images are resized on the fly, and when "removeBg" is on,
  Cloudinary cuts the bike out of its photo (transparent background).
*/
export function imageUrl(bike, width = 1000) {
  const src = bike?.image || "";
  if (!isCloudinary(src)) return width <= 500 && bike.thumb ? bike.thumb : src;
  return cloudinaryUrl(src, width, bike.removeBg);
}

function cloudinaryUrl(src, width, removeBg) {
  const parts = [];
  if (removeBg) parts.push("e_background_removal");
  parts.push(`c_limit,w_${width}`);
  parts.push(removeBg ? "f_png" : "f_auto,q_auto");
  return src.replace("/image/upload/", `/image/upload/${parts.join("/")}/`);
}

/* Lets the browser pick the small or large file for the space available. */
export function imageSrcSet(bike) {
  const src = bike?.image || "";
  if (isCloudinary(src)) return bike.removeBg ? undefined : `${cloudinaryUrl(src, 480)} 480w, ${cloudinaryUrl(src, 1000)} 1000w`;
  return bike.thumb ? `${bike.thumb} 480w, ${src} 1000w` : undefined;
}

export function isCutout(bike) {
  return bike.display !== "photo" || (bike.removeBg && isCloudinary(bike.image));
}

export function sortBikes(items = []) {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/* Fetches the live inventory, falling back to the bundled list. */
export function useInventory() {
  const [state, setState] = useState({ items: sortBikes(seed), loading: true, source: "seed" });

  useEffect(() => {
    let alive = true;
    fetch(`${INVENTORY_URL}?t=${Date.now()}`, { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (!alive) return;
        if (Array.isArray(data.items)) {
          setState({ items: sortBikes(data.items.filter((b) => !b.hidden)), loading: false, source: "live" });
        } else {
          setState((s) => ({ ...s, loading: false }));
        }
      })
      .catch(() => alive && setState((s) => ({ ...s, loading: false })));
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
