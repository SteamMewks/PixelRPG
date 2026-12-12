# ブリザード命中

ブリザードの基本範囲は4タイル、90度の扇形。淡い青の面と外周、Lv3以上で加わる白い十字の上に、ダメージが通った敵ごとに霜を表示する。着弾時の (en.x, combatY(en)) を中心とし、外れや完全吸収では追加しない。

左右の小さな核から対称にシアンの結晶が育ち、3コマ目で枝を広げてから溶ける。薄い青の上でも輪郭を残すため、縁は青藍 #293e87 とした。全コマで中央の4列と上下各3行は透明。ダメージ数字の前に再生し、HPバーや白い十字との重なりを実画面で確認する。

16×16、中央 (8,8)、横一列で余白なし。各50msで左から一度再生し、250msで消す。拡大時は整数倍で補間を切る。

## 再生成と統合確認

手描きの source.json を編集し、リポジトリ直下から実行する。制作環境は Python 3.12、Pillow 12.3.0。単体HTMLには atlas.png と atlas.json から得たフレーム情報を埋め込む。preview.png と scene.png は確認用。最後の3コマンドはゲームへの統合後に使う。

```sh
studio=.agents/skills/pixel-art-studio
python3 -m pip install -r "$studio/requirements.txt"
python3 "$studio/scripts/pixel_art.py" render assets/blizzard/source.json --out assets/blizzard --columns 5 --padding 0 --scale 8
python3 "$studio/scripts/pixel_art.py" inspect assets/blizzard/atlas.png --size 80 16 --max-colors 3 --binary-alpha
python3 tools/embed_impacts.py
python3 tests/impact_exports.py
python3 -B tests/blizzard.py assets/blizzard/scene.png
```
