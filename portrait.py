"""Convert the LeePerrySmith.glb distributed by Three.js. See public/licenses/sky.txt."""
import numpy as np
from pathlib import Path
import sys
b=Path(sys.argv[1]).read_bytes()
l=int.from_bytes(b[12:16],'little')
raw=b[28+l:]
vertices=np.frombuffer(raw,'<f4',9279*3,106104).reshape(-1,3)
index=np.frombuffer(raw,'<u2',53052).reshape(-1,3)
index=index[np.min(vertices[index,1],1)>-1.12]
uv=np.frombuffer(raw,'<f4',9279*2,328800).reshape(-1,2)
used,remap=np.unique(index.ravel(),return_inverse=True)
x,y,z=vertices[used].T
coords=np.stack([x*(.055+.003*np.tanh(y-1)),y*.054+.027,(z-.22)*.055],1)
Path('public/portrait.bin').write_bytes(len(used).to_bytes(4,'little')+coords.astype('<f4').tobytes()+uv[used].tobytes()+remap.astype('<u2').tobytes())
