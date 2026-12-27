// Optional PNG export — load only where a game offers it.
// Neutral bust (avatarSVG is never mid-glance), transparent background.
// Unchosen Blueman exports fine, as in the lab.
import { avatarSVG, cleanAvatar } from "./avatar-core.js";
export async function avatarPNGBlob(player, { size = 512 } = {}) {
  if (!Number.isInteger(size) || size < 1)
    throw new Error(`PNG size must be a positive integer, got ${size}`);
  if (typeof document === "undefined")
    throw new Error("PNG export needs a browser (document/canvas)");
  const url = URL.createObjectURL(
    new Blob([avatarSVG(player, { size, label: null })], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise((ok, bad) => {
      img.onload = ok;
      img.onerror = () => bad(new Error("PNG export failed: avatar SVG would not load"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d").drawImage(img, 0, 0, size, size);
    if (canvas.toBlob)
      return await new Promise((ok, bad) => canvas.toBlob(
        b => b ? ok(b) : bad(new Error("PNG export failed: canvas produced no image")),
        "image/png"));
    // Older browsers: dataURL fallback, decoded back into a Blob.
    const bin = atob(canvas.toDataURL("image/png").split(",")[1]);
    return new Blob([Uint8Array.from(bin, c => c.charCodeAt(0))], { type: "image/png" });
  } finally { URL.revokeObjectURL(url); }
}
export async function downloadAvatarPNG(player, { size = 512, filename } = {}) {
  const slug = cleanAvatar(player).name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const name = filename || `avatar${slug ? "-" + slug : ""}.png`;
  const url = URL.createObjectURL(await avatarPNGBlob(player, { size }));
  const a = document.createElement("a");
  a.href = url; a.download = name.endsWith(".png") ? name : name + ".png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return a.download;
}
