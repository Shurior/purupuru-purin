# ぷるぷるプリン / Purupuru Purin

ふって、つまんで、ひっぱって遊ぶ、ぷるぷるのプリン。スマホとパソコンのブラウザで動きます。

A wobbly pudding toy for phones and desktops. Shake it, pinch it, pull it, let go.

**[遊ぶ / Play](https://shurior.github.io/purupuru-purin/)**

![お皿にのった2つのプリン](docs/screenshot.jpg)

## 遊び方

| 操作 | 起きること |
|---|---|
| プリンをつまんで引っぱる | 伸びて、離すと揺れる |
| プリンを軽くたたく | 反対側へ揺れる |
| お皿や背景を左右に動かす | 2つまとめて揺れる |
| スマホを振る | 振った向きに揺れる（iPhoneは最初に「スマホをふって遊ぶ」を押す） |
| 矢印キー | キーボードでも揺らせる |

「ぷる」は反対側まで揺れ返した回数、「ごっつん」は2つがぶつかった回数です。

## 手元で動かす

インストールもビルドも要りません。Python 3 だけで開けます。

```sh
python3 serve.py
```

スマホで「振る」を試すには https が必要です。同じ Wi-Fi につないで、次を実行します（OpenSSL が必要）。

```sh
python3 serve.py --phone
```

表示された住所をスマホで開くと、自分で作った証明書なので警告が出ます。自分のパソコンの住所だと確かめてから進んでください。

## 改造する

味を足す、別の食べ物にするなど、自由に使ってください。

| 変えたいこと | ファイル |
|---|---|
| 味（色・つや・飾り）を足す | [site/js/looks.js](site/js/looks.js) と [index.html](site/index.html) のボタン |
| やわらかさ、ぶつかり方 | [site/js/physics.js](site/js/physics.js) |
| 形 | [site/js/shape.js](site/js/shape.js) |
| 音 | [site/js/sound.js](site/js/sound.js) |
| 言葉（日本語・英語） | [site/js/words.js](site/js/words.js) |

### しくみ

- プリン1個は「横揺れ」「遅れてくる波」「上下のつぶれ」の3つのばねでできています。
- 計算結果の数字だけを渡し、表面の変形は画面を描く側（シェーダー）で行います。
- プリン、クリーム、さくらんぼの形も、音も、すべてコードで作っています。

揺れの計算は画面なしでテストできます（Node.js 20 以上）。

```sh
npm test
```

## プライバシー

遊んだ回数や画像をどこかに送ることはありません。シェア画像は端末の中で作り、ボタンを押したときだけ共有画面やXを開きます。

## License

[MIT](LICENSE). Bundled [three.js](https://threejs.org) r180 keeps its own [MIT license](site/vendor/three/LICENSE).
