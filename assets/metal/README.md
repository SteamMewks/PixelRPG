# メタル命中

メタルは4タイルの直線上で敵ごとに判定する。既存の銀灰の帯と白い芯は術者から終点まで続くため、ダメージが通った敵の座標 (en.x, combatY(en)) に破片を追加して命中位置を示す。外れや完全吸収では追加しない。

既存の帯の銀灰 #b7bec6 と白 #f8fafc を使い、明るい足場でも形が残るように濃い灰色 #39404d で縁取った。大きな破片が右上と左下へ、小さな破片が反対方向へ斜めに弾ける。全コマで中央4×4と上下各2行を透明にした。銀白の線の後、ダメージ数字の前に再生し、HPバーとの距離をゲーム画面で確認する。

16×16、中央 (8,8)、横一列で余白なし。各40msで左から一度再生し、200msで消す。拡大時は整数倍で補間を切る。

## 再生成と統合確認

手描きの source.json を編集し、リポジトリ直下から実行する。制作環境は Python 3.12、Pillow 12.3.0。単体HTMLには atlas.png と atlas.json から得たフレーム情報を埋め込む。preview.png と scene.png は確認用。最後の3コマンドはゲームへの統合後に使う。

```sh
studio=.agents/skills/pixel-art-studio
python3 -m pip install -r "$studio/requirements.txt"
python3 "$studio/scripts/pixel_art.py" render assets/metal/source.json --out assets/metal --columns 5 --padding 0 --scale 8
python3 "$studio/scripts/pixel_art.py" inspect assets/metal/atlas.png --size 80 16 --max-colors 3 --binary-alpha
python3 tools/embed_impacts.py
python3 tests/impact_exports.py
python3 -B tests/metal.py assets/metal/scene.png
```
