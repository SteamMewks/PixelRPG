"""Run isolated browser journeys. JSON lines on stdout, diagnostics on stderr."""
from pathlib import Path
import argparse, json, sys, time
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
args = argparse.ArgumentParser()
args.add_argument('--html', type=Path, default=next(root.glob('*.html')))
args.add_argument('--seeds', type=int, nargs='+', default=[1,2,3,4])
args.add_argument('--tiers', type=int, nargs='+', default=[0,1,2,3])
args.add_argument('--builds', nargs='+', default=['melee','ranged','magic'])
args.add_argument('--fps', type=int, default=20)
args.add_argument('--limit', type=int, default=360, help='simulation seconds per floor')
args.add_argument('--mana', action='store_true', help='drink mana potions when unable to cast')
args.add_argument('--dodge', action='store_true', help='evade ordinary charge zones on floors 1-9')
args.add_argument('--kite', action='store_true', help='retreat from melee while waiting for spell MP on floors 1-9')
args.add_argument('--robe', action='store_true', help='replace starting armor with the mage robe')
args.add_argument('--robe-control', action='store_true',
                  help='equip the mage robe but disable its MP recovery in this test')
sweeps = args.add_mutually_exclusive_group()
sweeps.add_argument('--sweep-reserve', action='store_true', help='use staff sweep only with MP left for the selected spell')
sweeps.add_argument('--sweep', action='store_true', help='prioritize staff sweep against groups (magic presets only)')
args.add_argument('--arrows', action='store_true', help='record ordinary enemy arrow outcomes')
args.add_argument('--sidestep', action='store_true', help='record arrows and attempt a lateral dodge')
args.add_argument('--trace', action='store_true')
opt = args.parse_args()
if (opt.sweep or opt.sweep_reserve) and not set(opt.builds) <= {'magic', 'magic-party'}:
    args.error('staff sweep requires --builds magic or magic-party')
script = Path(__file__).with_suffix('.js').read_text()
html = opt.html.read_text().replace('function startGame() {',
    'window.journey=({seed,tier,build,fps,limit,mana,dodge,kite,robe,robeControl,sweep,reserve,arrows,sidestep})=>{'+script+'};function startGame() {')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for seed in opt.seeds:
        for tier in opt.tiers:
            for build in opt.builds:
                page = browser.new_page()
                page.route('http://localhost/',lambda r:r.fulfill(content_type='text/html',body=html))
                errors=[]
                page.on('pageerror', lambda e:errors.append(str(e)))
                if opt.trace:
                    page.on('console',lambda m:print(m.text,file=sys.stderr,flush=True))
                start = time.monotonic()
                page.goto('http://localhost/')
                result = page.evaluate('options=>journey(options)',dict(seed=seed,tier=tier,build=build,fps=opt.fps,limit=opt.limit,mana=opt.mana,dodge=opt.dodge,kite=opt.kite,robe=opt.robe or opt.robe_control,robeControl=opt.robe_control,sweep=opt.sweep or opt.sweep_reserve,reserve=opt.sweep_reserve,arrows=opt.arrows or opt.sidestep,sidestep=opt.sidestep))
                if errors:
                    raise RuntimeError(errors)
                print(json.dumps(result,ensure_ascii=False),flush=True)
                print(seed,tier,build,result['outcome'],len(result['floors']),round(time.monotonic()-start,1),file=sys.stderr,flush=True)
                page.close()
