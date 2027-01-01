// 結果の画像づくりとシェア。画像は端末の中で作り、ボタンを押すまでどこにも送らない
import { t } from "./words.js";

const W = 1200, H = 900;
let blob = null, url = null, text = "";

function draw(stage, world) {
  const c = stage.snapshot(W, H), g = c.getContext("2d");
  const font = getComputedStyle(document.body).fontFamily;
  g.textAlign = "center"; g.fillStyle = "#fff6e6";
  g.font = `800 44px ${font}`; g.fillText(t.title, W / 2, 84);
  g.font = `800 92px ${font}`; g.fillText(t.result(world.wobbles, world.hits), W / 2, 190, W - 120);
  return c;
}

export function setupShare(stage, world) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("card"), img = $("card-image");
  const file = () => new File([blob], "purupuru-purin.png", { type: "image/png" });

  $("share").addEventListener("click", async () => {
    const c = draw(stage, world);
    blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
    if (!blob) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    text = t.text(world.wobbles, world.hits);
    img.src = url; img.alt = text;
    $("save").href = url;
    const canSend = !!navigator.canShare?.({ files: [file()] });
    $("send").hidden = !canSend;
    const q = new URLSearchParams({ text });
    if (location.protocol === "https:") q.set("url", location.origin + location.pathname);
    $("post").href = `https://x.com/intent/post?${q}`;
    dialog.showModal();
  });
  $("send").addEventListener("click", async () => {
    try { await navigator.share({ files: [file()], text }); } catch {}   // とじただけならそのまま
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
}
