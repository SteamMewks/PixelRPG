# ライト命中

ライトの基本範囲は3タイル、120度の扇形。ダメージが通った敵ごとに着弾時の座標 (en.x, combatY(en)) を中心として金色の四芒光を再生する。外れや完全吸収では追加しない。

既存の白黄の扇形は加算合成で描かれる。扇形の後に Canvas の合成方式を通常の source-over に切り替え、不透明度を1に戻してから描く。暗い琥珀色 #994c0a の細い縁を明るい背景でも保つため、加算合成のまま重ねない。

40msで光輪が現れ、切れた弧が外へ広がる。中央の光は160msで消え、最後の40msは弧の先端が残る。上下各2行は全コマ透明。ダメージ数字とHPバーとの距離を実画面で確認する。

16×16、中央 (8,8)、横一列で余白なし。各40msで左から一度再生し、200msで消す。拡大時は整数倍で補間を切る。

## 再生成と統合確認

手描きの source.json を編集し、リポジトリ直下から実行する。制作環境は Python 3.12、Pillow 12.3.0。単体HTMLには atlas.png と atlas.json から得たフレーム情報を埋め込む。preview.png と scene.png は確認用。最後の3コマンドはゲームへの統合後に使う。

```sh
studio=.agents/skills/pixel-art-studio
python3 -m pip install -r "$studio/requirements.txt"
python3 "$studio/scripts/pixel_art.py" render assets/light/source.json --out assets/light --columns 5 --padding 0 --scale 8
python3 "$studio/scripts/pixel_art.py" inspect assets/light/atlas.png --size 80 16 --max-colors 4 --binary-alpha
python3 tools/embed_impacts.py
python3 tests/impact_exports.py
python3 -B tests/light.py assets/light/scene.png
```
