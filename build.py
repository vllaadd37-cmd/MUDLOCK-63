"""Build a fully portable, single-file edition with Python 3."""
from pathlib import Path
import re
from base64 import b64encode

ROOT = Path(__file__).resolve().parent

def include(match):
    source = ROOT / match.group(1)
    if source.suffix in {'.css', '.js', '.html'}:
        return expand(source.read_text(encoding='utf-8'))
    return b64encode(source.read_bytes()).decode('ascii')

def expand(template):
    return re.sub(r'[{][{]((?:src|assets|vendor)/[A-Za-z0-9._-]+)[}][}]', include, template)

page = expand((ROOT / 'template.html').read_text(encoding='utf-8'))
out = ROOT / 'MUDLOCK-63.html'
out.write_text(page, encoding='utf-8')
print(out)
