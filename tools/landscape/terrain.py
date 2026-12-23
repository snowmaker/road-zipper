"""Resample USGS elevation around the Golden Gate to a small offline game asset.
Source: public domain USGS National Map, 3DEP 1/3 arc second DEM, tile n38w123.
https://data.usgs.gov/datacatalog/data/USGS%3A3a81321b-c153-416f-98b7-cc8e5f0e17c3
Run: python3 tools/landscape/terrain.py  (Python >=3.10, Pillow, requests)
The local tools/landscape/region.bin cache is optional and never used by the game.
"""
from array import array
from io import BytesIO
from pathlib import Path
import math,struct,requests
from PIL import Image

HERE = Path(__file__).resolve().parent
URL='https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n38w123/USGS_13_n38w123.tif'
CACHE = HERE/'region.bin'
COLUMNS, ROWS = range(9,16), range(1,7)
WIDTH = 512*len(COLUMNS)
HEIGHT = 512*len(ROWS)
def get(start,end):
    data=requests.get(URL,headers={'Range':f'bytes={start}-{end-1}'},timeout=40)
    data.raise_for_status()
    assert len(data.content)==end-start, f'bad range {start}..{end} {data.headers}'
    return data.content

def tile(data):
    # Rewrap individual losslessly encoded TIFF tiles for decoding with Pillow/libtiff.
    tags=[(256,4,1,512),(257,4,1,512),(258,3,1,32),(259,3,1,5),
          (262,3,1,1),(273,4,1,256),(277,3,1,1),(278,4,1,512),
          (279,4,1,len(data)),(284,3,1,1),(317,3,1,3),(339,3,1,3)]
    header=b'II*\0\x08\0\0\0'+struct.pack('<H',len(tags))+b''.join(struct.pack('<HHII',*tag)for tag in tags)
    im=Image.open(BytesIO(header.ljust(256,b'\0')+data))
    return array('f',im.tobytes())

def read():
    if CACHE.exists() and CACHE.stat().st_size==4*WIDTH*HEIGHT:
        with open(CACHE,'rb') as f:
            result=array('f')
            result.fromfile(f,WIDTH*HEIGHT)
            return result
    Image.MAX_IMAGE_PIXELS=120_000_000
    im=Image.open(BytesIO(get(0,131072)))
    assert im.width==10812 and im.height==10812 and im.tag_v2[322]==512
    assert im.tag_v2[259]==5 and im.tag_v2[317]==3
    off,length=im.tag_v2[324],im.tag_v2[325]
    rowlen=math.ceil(im.width/512)
    result=array('f',[0.0])*(WIDTH*HEIGHT)
    for y,row in enumerate(ROWS):
        low,high=rowlen*row+COLUMNS.start,rowlen*row+COLUMNS.stop-1
        raw=get(off[low],off[high]+length[high])
        for x,col in enumerate(COLUMNS):
            index=rowlen*row+col
            start=off[index]-off[low]
            vals=tile(raw[start:start+length[index]])
            for k in range(512):
                pos=WIDTH*(512*y+k)+512*x
                result[pos:pos+512]=vals[512*k:512*k+512]
        print('Decoded row',row,len(raw))
    with open(CACHE,'wb') as f:
        result.tofile(f)
    return result

if __name__=='__main__':
    data=read()
    print(len(data),min(data),max(data))

# Approximate tangent plane centered on the suspension span, X east and Z south.
# The bridge runs just west of north.
LAT,LON=37.81979,-122.47837
A=0.082
C,S=math.cos(A),math.sin(A)
def plane(lat,lon):
    x,z=(lon-LON)*88044,(LAT-lat)*110990
    return x*C-z*S,z*C+x*S
def geo(x,z):
    return LAT-(z*C-x*S)/110990,LON+(x*C+z*S)/88044
def dem(x,z):
    lat,lon=geo(x,z)
    u,v=(lon+123)*10800+5.5-512*COLUMNS.start,(38-lat)*10800+5.5-512*ROWS.start
    a,b=math.floor(u),math.floor(v)
    assert 0<=a<WIDTH-1 and 0<=b<HEIGHT-1, (x,z,a,b)
    fu,fv=u-a,v-b
    i=a+b*WIDTH
    return ((data[i]*(1-fu)+data[i+1]*fu)*(1-fv)+(data[i+WIDTH]*(1-fu)+data[i+WIDTH+1]*fu)*fv)

def steps(segments):
    a=segments[0]
    values=[a]
    for b,stride in segments[1:]:
        n=round((b-a)/stride)
        values.extend(round(a+(b-a)*(i+1)/n) for i in range(n))
        a=b
    return values

def xwarp(x):
    if x<-1400:return int(round(-1400+(x+1400)*.72))
    if x>1100:return int(round(1100+(x-1100)*.46))
    return x

def zwarp(z):
    if z<-2600:return int(round(-2600+(z+2600)*.61))
    if z>2300:return int(round(2300+(z-2300)*.35))
    return z

def quantize(x,z):
    h=max(0,dem(x,z)-1)
    if 4250<x<5500 and -720<z<100: return 0 # hand-built Alcatraz
    if h<=120:return round(h)
    if h<=300:return 120+round((h-120)*.5)
    return min(255,210+round((h-300)*.125))

def compile_data(out):
    import base64,json
    X=steps([-5800,(-1900,155),(-660,52),(-320,26),(210,10),(600,28),(1750,65),(9500,140)])
    Z=steps([-7600,(-2600,185),(-2270,52),(-1550,20),(-610,11),(900,90),(1590,11),(2290,20),(3100,65),(8400,155)])
    result=[quantize(x,z) for z in Z for x in X]
    print(len(X),len(Z),len(result),sum(n>0 for n in result),'est. visible vertices')
    # Byte RLE only for zero ocean. The HTTP server can additionally apply gzip or Brotli.
    packed=bytearray()
    zero=0
    for n in result+[1]:
        if n==0 and zero<255:
            zero+=1
            continue
        if zero:
            packed.extend([0,zero])
            zero=0
        if n==0:zero=1
        else:packed.append(n)
    packed.pop()
    encoded=base64.b64encode(packed).decode('ascii')
    with open(out,'w') as f:
        f.write('// Elevation sampled from USGS 3DEP 1/3 arc-second (public domain).\n')
        f.write('// For source, resampling and local projection, see tools/landscape/terrain.py.\n')
        f.write('export const X = '+json.dumps(list(map(xwarp,X)))+';\n')
        f.write('export const Z = '+json.dumps(list(map(zwarp,Z)))+';\n')
        f.write("const heights = '"+encoded+"';\n")
        f.write("""
export function elevations() {
  const data = atob(heights);
  const h = new Float32Array(X.length * Z.length);
  for (let i = 0, j = 0; i < data.length; i++) {
    const code = data.charCodeAt(i);
    if (!code) j += data.charCodeAt(++i);
    else h[j++] = code <= 120 ? code : code <= 210 ? 120 + 2 * (code - 120) : 300 + 8 * (code - 210);
  }
  return h;
}
""")
    print('Wrote',out,out.stat().st_size,'bytes')
    for lat,lon in [(37.8267,-122.423),(37.78977,-122.39699),(37.79519,-122.40277),(37.80239,-122.40585),(37.75517,-122.45265)]:
        x,z=plane(lat,lon)
        print(lat,lon,'→',xwarp(x),zwarp(z))

if __name__=='__main__':
    compile_data(HERE.parent.parent/'web/js/bay-height.js')
