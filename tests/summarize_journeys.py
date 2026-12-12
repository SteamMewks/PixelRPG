"""Validate raw journey JSONL and emit a compact run table to stdout."""
import csv
import json
import math
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

difficulties = ("NORMAL", "HARD", "VERY HARD", "ULTIMATE")
groups = defaultdict(list)
seen = set()
writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow('seed engraving difficulty build entry fps limit outcome floor cause seconds hp_lost hp_recovered xp entry_gold settlement_gold net_gold hp_pots mp_pots fire_cards ring_casts awake_pots gems kept special_reward'.split())
for file in sys.argv[1:]:
    for line in Path(file).read_text().splitlines():
        r = json.loads(line)
        seed, tier, build = r['seed'], r['tier'], r['build']
        if r.get('mana'): build += '+mp'
        if r.get('dodge'): build += '+dodge'
        if r.get('kite'): build += '+kite'
        if r.get('robe'): build += '+robe'
        if r.get('robeControl'):
            assert r['robe'] and not any(f.get('robeMp') for f in r['floors'])
            build += '-control'
        if r.get('sweep'): build += '+sweep'
        if r.get('sweepReserve'):
            assert r['sweep'] and not any(f.get('sweepConflict') for f in r['floors'])
            build += '-reserve'
        if r.get('sidestep'): build += '+sidestep'
        key = seed, tier, build, r['fps'], r.get('limit', 360)
        assert key not in seen, key
        seen.add(key)
        levels = r['floors']
        cards = Counter()
        for index, floor in enumerate(levels):
            assert floor['floor'] == index + 1
            if index:
                prev = levels[index-1]
                assert floor['hp'] == prev['endHp'] and floor['lv'] == prev['endLv'], key
            assert math.isclose(floor['hp'] - floor['loss'] + floor['healed'], floor['endHp'], abs_tol=1e-6)
            assert 0 <= floor.get('inside', 0) <= floor.get('charges', 0), key
            assert not floor.get('dodgeInputs') or (r.get('dodge') and index < 9), key
            assert 0 <= floor.get('kiteInputs',0) <= floor.get('lowMp',0) <= floor.get('spellChecks',0), key
            assert not floor.get('kiteInputs') or (r.get('kite') and index < 9), key
            assert not floor.get('robeMp') or r['gear']['armor'] == 'mages_robe', key
            assert 0 <= floor.get('sweepConflict',0) <= floor.get('sweeps',0), key
            assert not floor.get('sweeps') or (r.get('sweep') and floor['sweepMp'] > 0), key
            if r.get('arrows'):
                resolved = sum(floor.get(k,0) for k in ('contacts','allyContacts','wallStops','expired'))
                assert resolved <= floor.get('shots',0), key
                assert floor.get('beforeInput',0)+floor.get('locked',0) <= floor.get('wounds',0) <= floor.get('contacts',0), key
                assert 0 <= floor.get('arrowLoss',0) <= floor['loss'], key
                assert not floor.get('sideInputs') or r.get('sidestep'), key
            cards.update(floor['used'])
        total = lambda k: sum(f[k] for f in levels)
        assert total('xp') == r['xp'] and total('ticks')/r['fps'] == r['seconds']
        assert (r['outcome']=='clear') == (len(levels)==11 and 'reward' in r)
        assert (r['outcome']=='dead') == (levels[-1]['endHp']==0 and bool(r['cause']))
        assert ('gold' in r) == (r['outcome']!='timeout')
        difficulty = difficulties[tier]
        writer.writerow([seed, r['engraving'],difficulty,build,r['entry'],r['fps'],r.get('limit',360),r['outcome'],len(levels),
                         r['cause'] or '',r['seconds'],total('loss'),total('healed'),r['xp'],r['entryGold'],
                         r.get('gold',''),r['gold']-r['entryGold'] if 'gold' in r else '',
                         cards['hp_pot'],cards['mp_pot'],cards['card:fire'],cards['granted:fire'],cards['awake_pot'],
                         sum(r['gems'].values()),len(r.get('kept',[])),r.get('reward','')])
        for group in ['all',build,difficulty]:
            groups[group].append(r)
for group,runs in groups.items():
    wins = [r for r in runs if r['outcome']=='clear']
    counts = Counter(r['outcome'] for r in runs)
    median = round(statistics.median(r['seconds'] for r in wins),1) if wins else '-'
    print(group,len(runs),dict(counts),f'{len(wins)/len(runs):.1%}',median,file=sys.stderr)
    if group == 'all' or group in difficulties:
        continue
    measured = [r for r in runs if 'dodge' in r]
    if measured:
        counts = Counter()
        for r in measured:
            for f in r['floors']:
                counts.update({k: f.get(k, 0) for k in ('inside', 'charges', 'dodgeInputs', 'spellChecks', 'lowMp', 'kiteInputs', 'naturalMp', 'robeMp', 'sweeps', 'sweepMp', 'sweepConflict')})
        print(group, 'combat metrics', len(measured), dict(counts), file=sys.stderr)
    observed = [r for r in runs if r.get('arrows')]
    if observed:
        metrics = ('shots','contacts','allyContacts','wallStops','expired','wounds','arrowLoss','beforeInput','locked','sideInputs')
        totals = {k: sum(f.get(k,0) for r in observed for f in r['floors']) for k in metrics}
        print(group, 'arrow metrics', len(observed), totals, file=sys.stderr)
print('Total hours',sum(r['seconds'] for r in groups['all'])/3600,file=sys.stderr)
