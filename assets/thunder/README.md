# サンダー命中

サンダーは5タイルの直線上で敵ごとにダメージを判定する。既存の黄と青の稲妻は術者から終点まで伸び、Lv3以上で分岐する。命中位置を示すため、ダメージが通った敵の座標 (en.x, combatY(en)) に短い電弧を重ねる。外れや完全吸収では重ねない。

青白い折れ線の屈曲部に感電色 #fde047 の小さな芯を置き、2、3コマ目で枝を跳ねさせる。全コマで中央4×4と上下各2行を透明に保つ。既存の稲妻の後、ダメージ数字より先に再生する。HPバーとは上下の余白で重なりを避ける。

16×16、中央 (8,8)、隙間なしの横一列。各40msで左から順に一度再生し、200msで消す。拡大は整数倍で補間を切る。

## 再生成

手描きの source.json を編集し、リポジトリ直下から実行する。確認環境は Python 3.12、Pillow 12.3.0。単体HTMLに埋め込むのは atlas.png と atlas.json から得るフレーム情報。preview.png は開発用。

```sh
studio=.agents/skills/pixel-art-studio
python3 -m pip install -r "$studio/requirements.txt"
python3 "$studio/scripts/pixel_art.py" render assets/thunder/source.json --out assets/thunder --columns 5 --padding 0 --scale 8
python3 "$studio/scripts/pixel_art.py" inspect assets/thunder/atlas.png --size 80 16 --max-colors 3 --binary-alpha
python3 tools/embed_impacts.py
python3 tests/impact_exports.py
python3 -B tests/thunder.py assets/thunder/scene.png
python3 tests/thunder_aim.py results/thunder-aim.png
```
