const WORDS = {
  ja: {
    title: "ぷるぷるプリン", wobbles: "ぷる", hits: "ごっつん", looks: "あじ",
    purin: "プリン", coffee: "コーヒーゼリー", slime: "スライム",
    hintTouch: "ふって、つまんで、ひっぱって", hintMouse: "つまんで、ひっぱって、はなす",
    motion: "スマホをふって遊ぶ", motionNo: "動きの許可がもらえませんでした。指でも遊べます",
    sound: "音", soundOn: "音を消す", soundOff: "音を出す",
    share: "シェア", shareTitle: "できあがり", save: "画像を保存", send: "画像をシェア", post: "Xに投稿", close: "とじる",
    postHint: "Xの投稿画面には、保存した画像をつけてください。",
    result: (w, h) => `${w}ぷる・${h}ごっつん`,
    text: (w, h) => `ぷるぷるプリンを ${w}回 ぷるぷるさせて、${h}回 ごっつんさせた🍮`,
    pops: ["ぷるんっ", "ごっつん", "ぽよん", "むにっ"],
    noGl: "このブラウザでは3D表示が使えないため、遊べません。別のブラウザでお試しください。",
  },
  en: {
    title: "Purupuru Purin", wobbles: "wobbles", hits: "bumps", looks: "Flavor",
    purin: "Purin", coffee: "Coffee jelly", slime: "Slime",
    hintTouch: "Shake, pinch and pull", hintMouse: "Grab, pull, let go",
    motion: "Play by shaking", motionNo: "Motion was not allowed. Your fingers work too",
    sound: "Sound", soundOn: "Turn sound off", soundOff: "Turn sound on",
    share: "Share", shareTitle: "Order up", save: "Save image", send: "Share image", post: "Post on X", close: "Close",
    postHint: "Attach the saved image to your post on X.",
    result: (w, h) => `${w} wobbles, ${h} bumps`,
    text: (w, h) => `I got ${w} wobbles and ${h} bumps out of two puddings 🍮`,
    pops: ["boing", "bump", "wobble", "squish"],
    noGl: "This browser cannot show 3D graphics, so the toy cannot run. Please try another browser.",
  },
};
const asked = new URLSearchParams(location.search).get("lang");
export const lang = WORDS[asked] ? asked : (navigator.language || "").toLowerCase().startsWith("ja") ? "ja" : "en";
export const t = WORDS[lang];
