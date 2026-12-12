# TENFOLD 連続攻略テスト

Python 3、Playwright と /usr/bin/chromium が必要。リポジトリ直下で実行する。テスト用関数はブラウザに渡すHTMLにだけ注入する。試行ごとに新しいページで開始し、ゲームの保存データや配布HTMLは変更しない。

```sh
python tests/journey.py > solo.jsonl
python tests/journey.py --seeds 1 2 --builds melee-party ranged-party magic-party > party.jsonl
python tests/journey.py --tiers 0 --builds starter starter-party > starter.jsonl
python tests/summarize_journeys.py solo.jsonl party.jsonl starter.jsonl > journeys.csv
```

単独試行の例は次の通り。標準出力は1試行1行のJSON。進捗と --trace の各階・30秒単位の診断は標準エラーに出る。

```sh
python tests/journey.py --tiers 2 --builds ranged --seeds 1 --trace
git show ee878fe:TENFOLD_v16_combat_feedback.html > /tmp/tenfold-before.html
python tests/journey.py --html /tmp/tenfold-before.html --tiers 2 --builds ranged --seeds 1
```

## 試行条件

- ゲーム内の刻印8×8を journey-map-N から作り、戦闘用の Math.random に journey-play-N を使用。N が同じなら難易度と構成をまたいで同じ刻印を使用する。行動が変わると乱数の消費順は変わる。
- 難易度0〜3は NORMAL、HARD、VERY HARD、ULTIMATE。入場Lvは15、45、75、95。復元費ちょうどのGと既存の開発用装備プリセットの原型品を出発前に設定する。深度補正や追加スロットを付与しない。melee は剣、ranged は弓、magic は片手杖と紅炎の指輪。starter は NORMAL Lv1 の初期装備。-party は村でミナとカイを勧誘。全構成で初期デッキを使用する。
- 出発処理 startExpedition を通し、既存のビルド配分比に沿い、未使用ポイントを99上限で割り振り、ステータス画面の確定処理で反映する。starter は標準配分。移動はゲームの経路探索で階段を目指す。階段ボタンでのみ降りる。階層間で装備・所持品・HP・MPを外部から補充しない。
- 毎秒20回の update で進行し、5回/秒の頻度で操作を決定。最寄りの敵に通常攻撃、ファイアのカード、装備から使える魔法の順に入力。HP45%未満かつ連用警告なしの交戦時にHP薬を使用。10階では予告攻撃時に左右移動。拾える距離のアイテムを回収する。装備交換、武器技、MP薬や拾った別属性の魔法、撤退の積極的な利用はしない。
- 各階の上限はゲーム内360秒。11階で装備報酬を選んで精算した場合のみ clear。死亡時も精算する。持ち帰りは既定選択。timeout は未決着で精算なし。完走率は未決着を含む全試行が分母。時間は演算の実時間やメニュー操作時間を含まない。
- 描画ループを止めてゲーム内部の移動・戦闘処理に入力する。通常プレイヤーの操作、実機の描画負荷、全アイテムの最適運用は再現しない。

## 出力の読み方

hp_lost は各HP減少の合計。hp_recovered は薬・自然回復・レベルアップ等を含むHP増加の合計。直接の致死処理を cause に記録する。finishOrdinaryEnemyCharge は予告攻撃、resolveOrdinaryEnemyStrike は通常攻撃、resolveOrdinaryEnemyArrowImpact は敵の矢、resolveEnemySpell は敵魔法、heatDamage は熱毒。勝敗への間接的な寄与は判定しない。

xp は探索EXP、settlement_gold は復元費の返還込み、net_gold は出発費控除後。gems は宝石総数、kept は確定持ち帰り枚数。fire_cards は消費型ファイア、ring_casts は指輪の詠唱開始回数。JSONの floors に階別のHP・EXP・消費と取得、companions に仲間の状態、allyCards に仲間の魔法とMP薬を記録。kept 配列はカードの種類または装備キー。初期計測の一部には追加診断の allyCards、companions、limit がない。

## 記録の再集計

```sh
python tests/summarize_journeys.py results/before.jsonl
python tests/summarize_journeys.py results/after.jsonl
python tests/summarize_journeys.py results/extra.jsonl
```

before と after は同じ72条件の比較用。各行の seed・difficulty・build で対応する。extra は別条件の補足試験で、勝率の前後比較には含めない。各ファイルの標準出力が同名のCSV、標準エラーが完走率・完走時の中央値（秒）などの集計。集計時に階層の連続性、前階終了時と次階開始時のHP・レベル一致、HP増減、EXP、経過時間、帰還・死亡と精算有無を検査する。

```sh
python tests/journey.py --builds magic --mana
python tests/journey.py --tiers 0 --seeds 4 --builds magic --limit 720
```

--mana はファイアに必要なMPが足りず、HPが45%以上で警告期間外ならMP薬を使う。CSVでは magic+mp と表示する。--limit は各階の制限秒数。追加の延長試験には、同じ入力方針でも時間切れの判定だけで死亡や経路停止を判断できない点を確認する目的がある。

## 通常階の予告回避比較

```sh
python tests/journey.py --builds magic > off.jsonl
python tests/journey.py --builds magic --dodge > on.jsonl
python tests/summarize_journeys.py off.jsonl on.jsonl > paired.csv
```

--dodge は1〜9階で主人公対象の単体予告と範囲予告を調べ、最も近い円周までの余裕が6px以下なら、壁判定を含む8方向の移動先から最小余裕が最も増える方向を選ぶ。退避入力中は通常の攻撃指示・薬使用・経路更新を見送る。詠唱や攻撃硬直で実際には動けない場合がある。10階の左右回避は両条件で同じ。CSVでは +dodge を付ける。

各階の JSON で dodgeInputs は退避入力を選んだ回数、charges は対象の予告が解決した回数、inside は解決直前に主人公の戦闘中心が予告円内に残った回数。欠落時は0。円内でも射程、遮蔽、命中判定で被弾しないことがある。階の到達状況で予告の母数も変化するため、円内率と完走率は別々に比較する。

## MP不足時の距離維持

```sh
python tests/journey.py --builds magic --tiers 0 > normal.jsonl
python tests/journey.py --builds magic --tiers 0 --kite > kite.jsonl
python tests/summarize_journeys.py normal.jsonl kite.jsonl > kite.csv
```

--kite は通常階で魔法のMPが不足し、詠唱・魔法追跡・通常攻撃中でなければ、近接敵の通常攻撃開始距離に1タイルを足した範囲内で離れる入力を試す。弓敵は距離計算から除く。退避方向は予告回避と同じ探索を使う。--dodge と併用すると予告回避を優先。CSVでは +kite を付ける。

JSON の mp、endMp は各階の開始・終了時MP。spellChecks は敵を対象に魔法の使用を判断した回数、lowMp はそのうち薬使用判断後もMPが足りない回数、kiteInputs はそのうち距離維持入力を選んだ回数。これら3項目は欠落時0。戦闘中の全フレームの割合や成功した移動回数とは異なる。

## 魔術師のローブの装備比較

```sh
python tests/journey.py --builds magic --tiers 0 > leather.jsonl
python tests/journey.py --builds magic --tiers 0 --robe > robe.jsonl
python tests/summarize_journeys.py leather.jsonl robe.jsonl > armor.csv
```

--robe は出発前に鎧だけを既存の希少装備「魔術師のローブ」に交換する。CSVの構成名に +robe を付ける。NORMALの魔法型ではLv1 バランス型鎧からの交換でDEFが6から11、MDEFが2から19に変わる。20秒ごとのMP回復だけでなく防御性能も違うため、装備一枠の比較として扱う。ローブの入手確率は評価しない。

JSON の gear.armor は出発時の鎧、armorStats はその補正値。各階の naturalMp は自然回復量、robeMp はローブで回復したMP。どちらも実際に増えた分を集計し、0なら省略する。到達階や戦闘時間が変わるため、総回復量とともに魔法判断時のMP不足割合も確認する。

防御値をそろえる対照は `python tests/journey.py --builds magic --tiers 0 --robe-control`。ローブを装備してテスト中のみ専用のMP回復関数を無効にする。ゲームでは選べない条件。3群の記録を `python tests/summarize_journeys.py results/robe-{off,control,on}.jsonl` で集計できる。

## 片手杖の魔力波と魔法のMP競合

```sh
python tests/journey.py --builds magic --tiers 0 --robe > baseline.jsonl
python tests/journey.py --builds magic --tiers 0 --robe --sweep > sweep.jsonl
python tests/summarize_journeys.py baseline.jsonl sweep.jsonl > comparison.csv
```

--sweep は magic、magic-party 用。薬使用判断後、片手杖の魔力波の範囲内に敵が2体以上いるときに発動を試みる。実際の戦技の範囲判定、MP消費、再使用待ち時間を使う。発動成功時は同じ操作機会での魔法注文を見送り、失敗時は従来の魔法判断を続ける。CSVの構成名に +sweep を付ける。

JSON の各階で sweeps は発動回数、sweepMp は発動前後のMP減少量、sweepConflict は発動前に選択魔法のMPが足りていて発動後に不足した回数。0なら省略。発動成功時は spellChecks と lowMp に含めない。競合はMP条件だけを表し、その時点で魔法が命中したはずとは限らない。結果は results/robe-on.jsonl と results/robe-sweep.jsonl で比較できる。

比較の第3条件は `python tests/journey.py --builds magic --tiers 0 --robe --sweep-reserve`。魔力波を使用しても選択魔法1回分のMPが残る場合にだけ発動を試す。魔法を選択できない場合の予約は0。3条件は `python tests/summarize_journeys.py results/robe-{on,sweep,sweep-reserve}.jsonl` で集計できる。

## 通常弓の接触と横移動

```sh
python tests/journey.py --builds magic --tiers 0 --robe --arrows > arrows.jsonl
python tests/journey.py --builds magic --tiers 0 --robe --sidestep > side.jsonl
python tests/summarize_journeys.py arrows.jsonl side.jsonl > paired.csv
```

--arrows は通常敵の矢だけを追跡する。鏡の矢と予告攻撃は含めない。--sidestep は計測に加え、現在位置に向かう矢があれば毎秒5回の操作時に最も近い弾道から横に離れる。拘束中、詠唱中、通常攻撃中は入力しない。退避入力を選んだ回は薬・魔法等を見送る。CSVでは +sidestep を付ける。

通常敵は接近距離内で射線が通り、通常攻撃が可能なときに発射する。発射時の方向に毎秒560pxで進み、移動区間内の壁と最初の味方への接触を判定する。JSONの各階に次を記録し、0の項目は省略する。

- shots は発射、contacts は主人公への接触、allyContacts は味方への接触。接触後に命中判定があり、発射元が死亡済みならダメージは発生しない。
- wallStops と expired は接触せず消えた矢のうち、終点が通行不可のものとそれ以外。階終了時に飛行中の矢は発射数にだけ含める。
- wounds は主人公のHPを減らした矢の数、arrowLoss はそのHP減少量。beforeInput は発射から被弾までに操作機会がなかった件数、locked は操作機会がすべて拘束・詠唱・通常攻撃中だった件数。残りも移動余地や着弾までの時間に制約がある。
- sideInputs は横移動を指示した回数。移動成功数や回避数ではない。試行ごとに戦闘時間と敵構成が変わるため、発射数に対する接触・実被弾の割合と到達階を併記する。
