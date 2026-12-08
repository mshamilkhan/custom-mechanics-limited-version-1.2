/*
  Tiny GitHub client for the marketplace dashboard — runs entirely in the browser.

  The dashboard saves public/inventory/inventory.json and any new bike images
  in ONE commit on the deploy branch. The existing GitHub Action then builds
  and uploads the site to Hostinger, so changes are live a minute or two later.

  Configure with Vite env vars if the repo ever moves:
    VITE_GITHUB_REPO=owner/name   VITE_GITHUB_BRANCH=main
*/

export const REPO = import.meta.env.VITE_GITHUB_REPO || "mshamilkhan/custom-mechanics-limited-version-1.2";
export const BRANCH = import.meta.env.VITE_GITHUB_BRANCH || "main";
export const INVENTORY_PATH = "public/inventory/inventory.json";

const API = "https://api.github.com";
const TOKEN_KEY = "cm-dashboard-token";

/* ---------- token storage ---------- */

export function getSavedToken() {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";
}

export function saveToken(token, remember) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

/* ---------- base64 helpers (UTF-8 safe) ---------- */

export function textToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function base64ToText(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/* ---------- client ---------- */

export class GitHubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function createClient(token) {
  const request = async (path, { method = "GET", body } = {}) => {
    let res;
    try {
      res = await fetch(`${API}${path}`, {
        method,
        cache: "no-store",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new GitHubError("Couldn't reach GitHub. Check your internet connection.", 0);
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      const msg =
        res.status === 401
          ? "GitHub didn't accept this token. It may be wrong or expired."
          : res.status === 403 || res.status === 404
            ? "This token can't access the website repository. Give it Contents: Read and write on the repo."
            : data?.message || `GitHub error (${res.status})`;
      throw new GitHubError(msg, res.status);
    }
    return data;
  };

  const repo = `/repos/${REPO}`;

  return {
    /** Checks the token can write to the repo; returns the user's login. */
    async verify() {
      const [user, info] = await Promise.all([request("/user").catch(() => null), request(repo)]);
      if (info?.permissions && !info.permissions.push) {
        throw new GitHubError("This token can only read the repository — it needs Contents: Read and write.", 403);
      }
      return user?.login || "";
    },

    /** Reads the inventory file from the branch (not the deployed copy). */
    async readInventory() {
      try {
        const file = await request(`${repo}/contents/${INVENTORY_PATH}?ref=${encodeURIComponent(BRANCH)}`);
        const data = JSON.parse(base64ToText(file.content));
        return { items: Array.isArray(data.items) ? data.items : [], updatedAt: data.updatedAt, sha: file.sha };
      } catch (err) {
        if (err.status === 404) return { items: null, updatedAt: null, sha: null };
        throw err;
      }
    },

    /**
     * Publishes the inventory + new images in a single commit.
     * images: [{ path, base64 }]   expectedSha: blob sha we loaded (conflict check)
     */
    async publish({ inventory, images = [], message, expectedSha, force = false }) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const ref = await request(`${repo}/git/ref/heads/${encodeURIComponent(BRANCH)}`);
        const headSha = ref.object.sha;
        const head = await request(`${repo}/git/commits/${headSha}`);

        if (!force && expectedSha !== undefined) {
          const current = await request(`${repo}/contents/${INVENTORY_PATH}?ref=${headSha}`).catch((e) =>
            e.status === 404 ? null : Promise.reject(e)
          );
          if ((current?.sha || null) !== (expectedSha || null)) {
            throw new GitHubError("CONFLICT", 409);
          }
        }

        const blobs = await Promise.all(
          images.map((img) =>
            request(`${repo}/git/blobs`, { method: "POST", body: { content: img.base64, encoding: "base64" } }).then(
              (b) => ({ path: img.path, mode: "100644", type: "blob", sha: b.sha })
            )
          )
        );
        const json = JSON.stringify(inventory, null, 2) + "\n";
        const invBlob = await request(`${repo}/git/blobs`, {
          method: "POST",
          body: { content: textToBase64(json), encoding: "base64" },
        });

        const tree = await request(`${repo}/git/trees`, {
          method: "POST",
          body: {
            base_tree: head.tree.sha,
            tree: [...blobs, { path: INVENTORY_PATH, mode: "100644", type: "blob", sha: invBlob.sha }],
          },
        });
        const commit = await request(`${repo}/git/commits`, {
          method: "POST",
          body: { message, tree: tree.sha, parents: [headSha] },
        });

        try {
          await request(`${repo}/git/refs/heads/${encodeURIComponent(BRANCH)}`, {
            method: "PATCH",
            body: { sha: commit.sha, force: false },
          });
          return { commitSha: commit.sha, inventorySha: invBlob.sha };
        } catch (err) {
          // Someone pushed in between — rebuild the commit on the new head.
          if (err.status === 422 && attempt < 2) continue;
          throw err;
        }
      }
      throw new GitHubError("Could not publish — the branch kept changing. Please try again.", 409);
    },

    /** Deploy status of a commit: "queued" | "running" | "success" | "failure" | "unknown" */
    async deployStatus(commitSha) {
      try {
        const data = await request(`${repo}/actions/runs?head_sha=${commitSha}&per_page=5`);
        const run = data?.workflow_runs?.[0];
        if (!run) return "queued";
        if (run.status !== "completed") return "running";
        return run.conclusion === "success" ? "success" : "failure";
      } catch {
        return "unknown";
      }
    },
  };
}

/* ---------- images ---------- */

function encode(img, maxSize, transparent, quality) {
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  let dataUrl = canvas.toDataURL("image/webp", quality);
  let ext = "webp";
  if (!dataUrl.startsWith("data:image/webp")) {
    // Older Safari can't write WebP
    ext = transparent ? "png" : "jpg";
    dataUrl = canvas.toDataURL(transparent ? "image/png" : "image/jpeg", quality);
  }
  return { dataUrl, base64: dataUrl.split(",")[1], ext };
}

/**
 * Shrinks a photo in the browser so the site stays light: a 1000px version for
 * large views and a 480px version for cards, thumbnails and phones.
 * Keeps transparency and reports whether the image already has a transparent background.
 */
export function prepareImage(file, maxSize = 1000) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const probe = document.createElement("canvas");
      const w = (probe.width = Math.min(200, img.naturalWidth));
      const h = (probe.height = Math.max(4, Math.round((w / img.naturalWidth) * img.naturalHeight)));
      const ctx = probe.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const corners = [
        [1, 1],
        [w - 2, 1],
        [1, h - 2],
        [w - 2, h - 2],
      ];
      const transparent = corners.filter(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3] < 20).length >= 3;

      const large = encode(img, maxSize, transparent, 0.8);
      const small = encode(img, 480, transparent, 0.78);
      URL.revokeObjectURL(url);
      resolve({ ...large, small, transparent });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file couldn't be read as an image."));
    };
    img.src = url;
  });
}
