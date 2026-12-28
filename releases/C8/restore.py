#!/usr/bin/env python3
"""Restore the accepted C8 artifacts; no third-party packages."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote
import base64,gzip,json,os,tempfile,sys
ROOT=Path(__file__).resolve().parent
REMOTE='https://raw.githubusercontent.com/vllaadd37-cmd/MUDLOCK-63/main/releases/C8/'
HTML_SHA='cde5f54ca739e4fba43f478263ca9fc87662a1a803c46ec1e7e759a2cc61a877';HTML_SIZE=12948029;ZIP_SHA='87b8d60c81239e2240aeb590877693f3dee0b04bdb74781c0d712404672644b0';ZIP_SIZE=34388821
GZIP_SHA='b1a52a1fd6181783ef969b9cfcb65a18487b06078b0c2123fc4fdf0e884d7c4f';GZIP_SIZE=8446209;GAME_COUNT=9;PROJECT_COUNT=23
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
 output(out/'MUDLOCK-63-C8.html',b,HTML_SHA)
def project(out,online):
 m=json.loads(get('project-parts.json',online));chunks=[]
 if m['sha256']!=ZIP_SHA or m['bytes']!=ZIP_SIZE or len(m['parts'])!=PROJECT_COUNT:raise ValueError('Unexpected project manifest')
 for i,p in enumerate(m['parts'],1):
  name=f'parts/project.{i:03}.bin'
  if p['path']!=name:raise ValueError('Part order mismatch')
  chunks.append(check(get(name,online),p['sha256'],p['bytes'],name))
 b=check(b''.join(chunks),ZIP_SHA,ZIP_SIZE,'project ZIP');output(out/'MUDLOCK-63-C8-Project.zip',b,ZIP_SHA)
if __name__=='__main__':
 p=ArgumentParser(description=__doc__);mode=p.add_mutually_exclusive_group();mode.add_argument('--html',action='store_true');mode.add_argument('--project',action='store_true');p.add_argument('--download',action='store_true');p.add_argument('--out',type=Path,default=ROOT/'restored');a=p.parse_args()
 try:
  if not a.project:html(a.out,a.download)
  if not a.html:project(a.out,a.download)
 except (Exception,KeyboardInterrupt) as e:print('Could not restore:',e,file=sys.stderr);sys.exit(1)
