#!/usr/bin/env python3
"""Restore the accepted MUDLOCK C6 HTML and/or full portable project ZIP.
No external dependencies. After GitHub Download ZIP / clone, entirely offline.
If downloaded individually, use --download to retrieve the checked release parts.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote
import base64,gzip,json,os,re,sys,tempfile

ROOT=Path(__file__).resolve().parent
REMOTE='https://raw.githubusercontent.com/vllaadd37-cmd/MUDLOCK-63/main/releases/C6/'
ZIP_SHA='afa8659c220da09144edda32a476948138eba44bf5e47e76b811a280e5b3d300'
HTML_SHA='1a85b19027a2e2b398f0aadc119e1a1fee5728cddbce5a78714d288e24f74338'

def check(data,digest,title,size=None):
 if (size is not None and len(data)!=size) or sha256(data).hexdigest()!=digest:
  raise ValueError(f'Checksum failed: {title}')
 return data

def load(name,online):
 name=Path(name)
 if name.is_absolute() or '..' in name.parts:raise ValueError('Unsafe manifest path')
 p=ROOT/name
 if p.is_file():return p.read_bytes()
 if not online:raise FileNotFoundError(f'{name} not found; extract GitHub Download ZIP or add --download')
 with urlopen(REMOTE+quote(name.as_posix()),timeout=60) as f:return f.read()

def write(path,data,digest):
 if path.is_file():
  if sha256(path.read_bytes()).hexdigest()==digest:print('Already correct:',path);return
  raise FileExistsError(f'Will not overwrite different file: {path}')
 path.parent.mkdir(parents=True,exist_ok=True)
 fd,tmp=tempfile.mkstemp(prefix=path.name+'.',dir=path.parent)
 try:
  with os.fdopen(fd,'wb') as f:f.write(data)
  if sha256(Path(tmp).read_bytes()).hexdigest()!=digest:raise ValueError('Output write verification failed')
  os.replace(tmp,path)
 except BaseException:
  try:os.unlink(tmp)
  except FileNotFoundError:pass
  raise
 print('Ready:',path,'SHA256',digest)

def project(out,online):
 m=json.loads(load('project-parts.json',online));assert m['sha256']==ZIP_SHA
 if m['bytes']!=33838107 or len(m['parts'])!=23:raise ValueError('Unexpected project manifest')
 chunks=[]
 for i,p in enumerate(m['parts'],1):
  expected=f'parts/project.{i:03}.bin'
  if p['path']!=expected:raise ValueError('Part order mismatch')
  chunks.append(check(load(expected,online),p['sha256'],expected,p['bytes']))
 data=check(b''.join(chunks),ZIP_SHA,'complete project archive',33838107)
 write(out/'MUDLOCK-63-C6-Project.zip',data,ZIP_SHA)

def html(out,online):
 m=json.loads(load('game-parts.json',online));chunks=[]
 prefix=m['prefix'].encode();suffix=m['suffix'].encode()
 if len(m['parts'])!=9 or prefix!=b'window.mud63.push("' or suffix!=b'\");\n':raise ValueError('Unexpected HTML part manifest')
 for i,p in enumerate(m['parts'],1):
  expected=f'parts/game.{i:03}.js'
  if p['name']!=expected:raise ValueError('Part order mismatch')
  raw=check(load(expected,online),p['sha256'],expected,p['bytes'])
  if not raw.startswith(prefix) or not raw.endswith(suffix):raise ValueError('Wrong JavaScript wrapper')
  chunks.append(base64.b64decode(raw[len(prefix):-len(suffix)],validate=True))
 packed=check(b''.join(chunks),'d61df46fac19985edd8cc4c2b1a95ab23750bc5d191d90ebbf7c07c2f05a68cf','compressed HTML',8407349)
 data=check(gzip.decompress(packed),HTML_SHA,'standalone HTML',12865380)
 write(out/'MUDLOCK-63-C6.html',data,HTML_SHA)

def main():
 p=ArgumentParser(description=__doc__);mode=p.add_mutually_exclusive_group();mode.add_argument('--html',action='store_true',help='restore only the standalone game');mode.add_argument('--project',action='store_true',help='restore only the editable project ZIP');p.add_argument('--download',action='store_true',help='fetch missing release files from the original GitHub repository');p.add_argument('--out',type=Path,default=ROOT/'restored',help='destination directory; does not overwrite differing files');a=p.parse_args()
 if not a.project:html(a.out,a.download)
 if not a.html:project(a.out,a.download)
 return 0
if __name__=='__main__':
 try:sys.exit(main())
 except (Exception,KeyboardInterrupt) as e:print('Could not restore:',e,file=sys.stderr);sys.exit(1)
