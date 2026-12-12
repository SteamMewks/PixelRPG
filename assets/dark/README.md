# ダーク着弾

六つの欠片が黒い核へ引き込まれる。既存の闇属性の軌跡色 #af85ff を中間色とし、進行方向に淡い紫の先端、外側に濃い紫の尾を置いた。命中したときだけ既存の黒い円の上に重ね、着弾点に各16×16コマの中心 (8,8) を合わせる。各50ms、全250msで一度だけ再生する。

既存素材を流用せず、source.json の行で手描きした。開発環境は Python 3.12 と Pillow 12.3.0。リポジトリ直下で以下を実行し、編集後は単体HTMLの埋め込みデータも更新する。preview.png は確認用。

```sh
studio=.agents/skills/pixel-art-studio
python3 -m pip install -r "$studio/requirements.txt"
python3 "$studio/scripts/pixel_art.py" render assets/dark/source.json --out assets/dark --columns 5 --padding 0 --scale 8
python3 "$studio/scripts/pixel_art.py" inspect assets/dark/atlas.png --size 80 16 --max-colors 3 --binary-alpha
python3 tools/embed_impacts.py
python3 tools/embed_impacts.py --check
python3 tests/dark.py assets/dark/scene.png
```
