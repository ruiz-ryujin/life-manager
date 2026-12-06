# index.html を組み立てる（アイコンスプライトを埋め込み、キャッシュ用バージョンを付ける）
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
v = sys.argv[1] if len(sys.argv) > 1 else '1'
t = (root/'tools/index.template.html').read_text()
t = t.replace('__SPRITE__', (root/'assets/icons.svg.txt').read_text()).replace('__V__', v)
(root/'index.html').write_text(t)
sw = (root/'sw.js').read_text()
sw = re.sub(r"const VERSION = '[^']*'", f"const VERSION = 'michi-{v}'", sw)
(root/'sw.js').write_text(sw)
print('built v', v)
