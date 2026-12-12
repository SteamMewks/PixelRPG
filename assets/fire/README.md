# ファイア着弾

TENFOLD の炎色と既存の発光リングから橙・黄を採用。中心の白熱部分は最初の80msに集中させ、3コマ目から敵の中心を透かす。最後の2コマで火花が消える。16×16の中央 (8,8) を着弾点に合わせ、40、40、50、50、60ms の順に一度だけ再生する。描画時はスムージングを無効化し、各コマの切り出しには atlas.json の rect を使用する。

編集するのは source.json の各行と色。リポジトリ直下から以下で開発用出力を再生成する。ゲーム本体へは別途 PNG とフレーム情報を埋め込む。プレビューは確認用であり、ゲームには含めない。

```sh
studio=.agents/skills/pixel-art-studio
python3 -m pip install -r "$studio/requirements.txt"
python3 "$studio/scripts/pixel_art.py" render assets/fire/source.json --out assets/fire --columns 5 --padding 0 --scale 8
python3 "$studio/scripts/pixel_art.py" inspect assets/fire/atlas.png --size 80 16 --max-colors 3 --binary-alpha
python3 tools/embed_impacts.py
python3 tests/fire.py
```

ツールは SteamMewks/PixelDungeon の 03160c2c4e46194941dd71f1fdfb140f56f7a504 から移植。Python 3.12 と Pillow 12.3.0 で確認した。新規に手描きした本素材には同梱の参考画像や外部サービスを使用していない。
