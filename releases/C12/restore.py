#!/usr/bin/env python3
"""Restore the accepted C12 artifacts; no third-party packages."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote
import base64,gzip,json,os,tempfile,sys
ROOT=Path(__file__).resolve().parent
REMOTE='https://raw.githubusercontent.com/vllaadd37-cmd/MUDLOCK-63/main/releases/C12/'
HTML_SHA='2502bf69a6f7849c50b5e9059bf823adfdfff1971c1895d756e3deeebe2de838';HTML_SIZE=20181534;ZIP_SHA='515c72415c5a803fd6fa856ebea45dbaac3cc3e2001e45c5fb10a8d479e39ca8';ZIP_SIZE=48468308
GZIP_SHA='c872853697e7c4d69bf44e40ecabfca03c1969e78cea4d1580598b1d3da33788';GZIP_SIZE=10295821;GAME_COUNT=11;PROJECT_COUNT=33
def check(b,sha,size,label):
 if len(b)!=size or sha256(b).hexdigest()!=sha:raise ValueError('Checksum failed: '+label)
 return b
def get(name,online):
 p=Path(name)
 if p.is_absolute() or '..' in p.parts:raise ValueError('Unsafe path')
 local=ROOT/p
 if local.is_file():return local.read_bytes()
 if not online:raise FileNotFoundError(f'{name} not found. Extract entire repository ZIP or add --download.')
 with urlopen(REMOTE+quote(p.as_posix()),timeout=60) as f:return f.read()
def output(path,b,sha):
 if path.is_file():
  if sha256(path.read_bytes()).hexdigest()==sha:print('Already correct:',path);return
  raise FileExistsError(f'Will not overwrite different file: {path}')
 path.parent.mkdir(parents=True,exist_ok=True)
 fd,tmp=tempfile.mkstemp(prefix=path.name+'.',dir=path.parent)
 try:
  with os.fdopen(fd,'wb') as f:f.write(b)
  check(Path(tmp).read_bytes(),sha,len(b),'local write');os.replace(tmp,path)
 except BaseException:
  try:os.unlink(tmp)
  except FileNotFoundError:pass
  raise
 print('Ready:',path,'SHA256',sha)
def html(out,online):
 m=json.loads(get('game-parts.json',online));chunks=[];prefix=m['prefix'].encode();suffix=m['suffix'].encode()
 if len(m['parts'])!=GAME_COUNT or prefix!=b'window.mud63.push("' or suffix!=b'\");\n':raise ValueError('Unexpected HTML part manifest')
 for i,p in enumerate(m['parts'],1):
  name=f'parts/game.{i:03}.js'
  if p['name']!=name:raise ValueError('Part order mismatch')
  b=check(get(name,online),p['sha256'],p['bytes'],name)
  if not b.startswith(prefix) or not b.endswith(suffix):raise ValueError('Wrong JavaScript wrapper')
  chunks.append(base64.b64decode(b[len(prefix):-len(suffix)],validate=True))
 packed=check(b''.join(chunks),GZIP_SHA,GZIP_SIZE,'compressed HTML')
 b=check(gzip.decompress(packed),HTML_SHA,HTML_SIZE,'standalone HTML')
 output(out/'MUDLOCK-63-C12.html',b,HTML_SHA)
def project(out,online):
 m=json.loads(get('project-parts.json',online));chunks=[]
 if m['sha256']!=ZIP_SHA or m['bytes']!=ZIP_SIZE or len(m['parts'])!=PROJECT_COUNT:raise ValueError('Unexpected project manifest')
 for i,p in enumerate(m['parts'],1):
  name=f'parts/project.{i:03}.bin'
  if p['path']!=name:raise ValueError('Part order mismatch')
  chunks.append(check(get(name,online),p['sha256'],p['bytes'],name))
 b=check(b''.join(chunks),ZIP_SHA,ZIP_SIZE,'project ZIP');output(out/'MUDLOCK-63-C12-Project.zip',b,ZIP_SHA)
if __name__=='__main__':
 p=ArgumentParser(description=__doc__);mode=p.add_mutually_exclusive_group();mode.add_argument('--html',action='store_true');mode.add_argument('--project',action='store_true');p.add_argument('--download',action='store_true');p.add_argument('--out',type=Path,default=ROOT/'restored');a=p.parse_args()
 try:
  if not a.project:html(a.out,a.download)
  if not a.html:project(a.out,a.download)
 except (Exception,KeyboardInterrupt) as e:print('Could not restore:',e,file=sys.stderr);sys.exit(1)
