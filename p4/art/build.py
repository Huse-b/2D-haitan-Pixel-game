"""Draw P4's lagoon and seasonal sprites on the P1 pixel grid. Run from any directory."""
import json
import sys
from math import sin
from pathlib import Path
from random import Random

OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT.parents[1] / 'pixel' / 'art'))
from brush import Art, PALETTE, strip
from island import frame, waymark
from PIL import Image
from sprites import FISH, ICON, SEEDS

import flora
import props


def lantern(color):
    a = Art(16, 24)
    a.line(8, 8, 0, 8, 22)
    a.line(13, 7, 15, 7, 22)
    a.box(6, 18, 9, 20, 58)
    a.oval(8, 10, 7, 7, 8)
    a.oval(8, 10, 6, 6, color)
    a.oval(8, 10, 4, 6, color+1)
    a.oval(8, 10, 2, 6, 15)
    for y in (3, 16):
        a.box(4, y, 12, y+1, 8)
        a.line(13, 5, y, 11, y)
    a.line(23, 4, 9, 5, 7)
    return a


def pavilion(a):
    a.oval(148, 126, 65, 10, 33)
    for y in range(108, 131, 6):
        frame(a, 90, y, 117, 7, [8, 11, 18])
        a.line(20, 92, y+1, 205, y+1)
        for x in range(96+y%10, 200, 20):
            a.line(16, x, y+3, x+7, y+3)
    for x in (95, 189):
        frame(a, x, 64, 12, 57, [8, 3, 4]); a.line(6,x+2,74,x+2,114)
        for y in (70, 76, 110, 116):
            frame(a, x-2, y, 16, 5, [8, 12, 14])
    for y in (127, 132):
        frame(a, 120-(y-127), y, 56+2*(y-127), 6, [8, 12, 19])
    for x in (91,170):
        props.fence(a, x, 123, 2)
    # Curved tiled eaves with a pale ridge and stepped gold trim.
    for y, radius, height in [(72,70,39),(47,40,25)]:
        for dx in range(-radius,radius+1):
            x=148+dx
            top=y-height+int((height-5)*(abs(dx)/radius)**.62)
            bottom=y-int(6*(abs(dx)/radius)**6)
            a.line(8,x,top,x,bottom+4)
            a.line(25,x,top+1,x,bottom)
            for j in range(top+2,bottom):
                band=(bottom-j)%7
                tile=(dx+(bottom-j)//7*4)%9
                a.dot(x,j,24 if band==0 or tile==0 else 49 if band==6 or tile==1 else 48 if band>=3 else 26)
            a.line(12,x,bottom,x,bottom+2); a.dot(x,bottom,15)
            if dx%9==0: a.dot(x,bottom+2,8)
        for d in (-1,1):
            a.line(8,148,y-height,148+d*15,y-height+10,148+d*radius,y-6,148+d*(radius+4),y-12,width=4)
            a.line(13,148,y-height-1,148+d*15,y-height+9,148+d*radius,y-7,148+d*(radius+4),y-13,width=2)
            a.oval(148+d*(radius+4),y-13,2,2,15)
    a.oval(148,20,4,6,9); a.oval(148,19,3,5,13); a.oval(147,17,1,2,15)
    for x in (114,131,148,165,182):
        y=72+int(7*(1-((x-148)/36)**2))
        a.line(8,x,73,x,y+5)
        a.paste(lantern(58 if x in (114,148,182) else 12),x-8,y)
    for x in (90,209):
        frame(a,x-7,119,15,12,[8,11,12]); a.line(14,x-5,121,x+5,121)
        for j in (-4,0,4):
            a.oval(x+j,116-abs(j),5,4,25); a.oval(x+j,115-abs(j),4,3,28)
            a.oval(x+j,113-abs(j),2,2,58); a.dot(x+j,112-abs(j),15)


def lagoon():
    a=Art(480,270)
    a.box(0,0,479,269,45)
    r=Random(421)
    for y in range(270):
        edge=288+round(4*sin(y/12)+2*sin(y/5))
        for inset,c in [(205,42),(120,43),(66,44),(30,45),(13,46),(0,47)]:
            u=edge+inset+round(4*sin(y/5+inset)+7*sin(y/32))
            if u<480: a.line(c,u,y,479,y)
        a.line(35,0,y,edge+9,y)
        for dx,c in [(9,51),(7,52),(5,49),(4,17),(1,18),(-1,32),(-2,34)]:
            a.line(c,edge-4,y,edge+dx,y)
        for x in range(edge-6):
            dist=min(abs(y-(182+9*sin(x/49)))-15,abs(x-(150+6*sin(y/12)))-18+max(0,y-183),
                     abs(y-(158+0.28*(280-x)))-11+max(0,182-x))
            dist+=r.randrange(-1,2)+1.5*sin(x/5+y/4)
            if dist<4:
                a.dot(x,y,33 if dist>2 else 18 if dist>0 else 19 if dist>-3 or r.random()<.06 else 20)
    for _ in range(640):
        x,y=r.randrange(302,480),r.randrange(75,270)
        col=PALETTE.index(a.im.getpixel((x,y)))
        a.line(r.choice([col-1, col+1 if col<47 else 50]),x,y,x+r.randint(2,10),y)
    for i in range(880):
        x,y=r.randrange(280),r.randrange(95,270)
        if a.im.getpixel((x,y))!=PALETTE[35]: continue
        a.line(34,x-2,y-1,x,y,x+2,y-2); a.dot(x-1,y-2,37)
        if i%11==0: a.oval(x,y-3,2,1,23); a.dot(x,y-3,13)
    # Basalt ledges, moss, and a split cascade falling into the cove.
    a.box(0,0,479,68,24)
    for row in range(3):
        for x in range(-30+row%2*18,515,37):
            y=19+row*26+r.randint(-5,5)
            a.poly(61,x,y-18,x+9,y-27,x+32,y-26,x+40,y-13,x+38,y,x+1,y+4,edge=24)
            a.poly(62,x+3,y-18,x+10,y-24,x+30,y-23,x+36,y-16,x+23,y-13,x+8,y-12)
            a.line(63,x+6,y-18,x+12,y-22,x+23,y-21)
            a.line(24,x+10,y+1,x+14,y-9,x+19,y-11)
            a.line(25,x+2,y+4,x+32,y+4,width=2)
            if row<2 or r.random()<.28:
                for dx in range(4,32,5):
                    a.oval(x+dx,y-21+r.randint(-2,2),5,4,26)
                    a.line(29,x+dx-2,y-24,x+dx+2,y-25)
    for x in range(0,506,23):
        if not 342<x<419: flora.bush(a,x,r.randint(9,27),r,False)
    for x in range(347,409):
        y=78+round(4*sin(x/4))
        a.line(r.choice([44,45,46,47]),x,0,x,23)
        a.line(r.choice([47,51,52,54,55]) if not 386<x<392 else 44,x,24,x,y)
        a.line(53,x,22,x,25+r.randrange(7))
        a.line(51,x,65+r.randrange(12),x,y+4)
        a.oval(x,y+1,4,4,52); a.dot(x,y-2,53)
    for _ in range(80):
        x,y=r.randrange(325,426),r.randrange(80,95)
        a.line(r.choice([50,51,53]),x,y,x+r.randint(1,7),y)
    for x in range(-5,304,22):
        for y in (72,92,109): flora.bush(a,x,y+r.randrange(-6,4),r,y==109)
    for x,y in [(26,126),(4,149),(51,150),(256,129),(268,113),(251,242),(273,250),(50,239),(14,224),(80,246)]:
        flora.bush(a,x,y,r); flora.spike(a,x-8,y)
    for x in range(-8,293,24): flora.bush(a,x,r.randrange(263,278),r)
    for x,y in [(46,117),(254,112)]:
        for part in flora.palm(): a.paste(part,x-49,y-107)
    props.fence(a,4,220,5); props.fence(a,221,229,3)
    a.paste(waymark(False),5,138)
    pavilion(a)
    a.box(291,157,347,181,41)
    for x in range(276,345,8):
        frame(a,x,138,9,38,[8,11,18]); a.line(20,x+2,140,x+2,172)
        for y in (143,168): a.dot(x+4,y,9)
        for y in (148,160): a.line(16,x+5,y,x+5,y+r.randrange(2,6))
    for x in (283,311,340):
        for y in (142,174):
            frame(a,x-4,y-11,9,15,[8,10,12]);a.oval(x,y-10,5,3,8);a.oval(x,y-10,4,2,19);a.dot(x,y-10,11)
    for x,y in [(312,109),(331,114),(459,99),(451,112),(439,105),(352,229),(366,245),(318,224),(469,245),(447,228)]:
        a.oval(x,y+2,10,5,41); a.oval(x,y,10,5,25); a.oval(x,y-1,9,4,28)
        a.line(30,x-6,y-3,x+2,y-5); a.poly(44,x,y,x+11,y-3,x+11,y)
        if x%2:
            a.oval(x-3,y-4,5,2,57)
            for dx in [-3,0,3]: a.oval(x-3+dx,y-7+abs(dx)//2,2,3,60)
            a.line(15,x-5,y-6,x-2,y-6)
    return a


def fruit(pumpkin):
    a=Art(16,16)
    if pumpkin:
        for x in (5,10,8):
            a.oval(x,9,4,5,9); a.oval(x,9,3,4,12); a.oval(x-1,8,2,3,13)
            a.line(14,x-2,8,x-1,6)
        a.line(25,8,5,7,2,10,1,width=2); a.line(29,8,4,8,2,10,2)
    else:
        a.oval(8,9,6,5,8); a.oval(8,9,5,4,57); a.oval(7,8,4,3,58)
        a.line(60,4,8,6,6,9,6); a.dot(4,9,23)
        a.poly(28,8,5,4,2,7,3,9,1,9,4,13,3,10,6,7,5,edge=25)
        a.line(30,6,4,8,5)
    return a


def icons():
    parts=[]
    for pumpkin in (False,True):
        a=Art(16,16)
        a.stamp(0,1,SEEDS,dict(ICON, g=13 if pumpkin else 59, F=13 if pumpkin else 58, R=11 if pumpkin else 57))
        parts.extend([a,fruit(pumpkin)])
    for low,mid,high in [(11,13,15),(25,28,30),(41,55,52)]:
        a=Art(16,16)
        a.stamp(0,2,FISH,dict(ICON,V=mid,u=high,B=low,m=mid,d=low,L=high,i=51))
        if mid==28: a.line(25,6,6,7,9);a.line(25,8,5,9,8)
        if mid==55: a.line(53,4,8,9,8)
        parts.append(a)
    ray=Art(16,16)
    ray.stamp(0,0,'''
.............kk.
..........kkkBk.
........kkBVVk..
......kkBVVVBk..
....kkBVVuLVBkk.
...kBBVVVVVVLwk.
..kBBVVLwwVwkkk.
.kBkkBVwwwwwwk..
.k...kBVwwVkk...
k....kBBVVVBk...
.k...kBBVVLk....
..k..kBBVVk.....
.....kBBVk......
.....kBBk.......
.....kkk........
''',dict(ICON,B=61,V=55,L=54))
    moon=Art(16,16)
    moon.oval(7,8,6,6,1);moon.oval(7,8,5,5,14)
    moon.d.ellipse((6,0,16,10),(0,0,0,0));moon.line(13,10,3,14,3);moon.line(13,12,1,12,5)
    return strip(parts+[ray,moon])


def plants():
    parts=[]
    for pumpkin in (False,True):
        for stage in range(4):
            a=Art(24,24)
            a.oval(12,20,5,1,9)
            height=[3,9,14,16][stage]
            a.line(25,12,19,12,20-height,width=2)
            for i in range(stage+1):
                y=21-height+i*4
                for d in (-1,1):
                    x=12+d*(4+i%2*2)
                    a.oval(x,y,4,2,25);a.oval(x,y-1,3,1,28 if pumpkin else 29)
                    a.line(30,x,y-2,x-d*2,y-1)
            if stage==2:
                for x,y in [(8,10),(16,14)]: a.oval(x,y,2,2,15);a.dot(x,y,13)
            if stage==3:
                if pumpkin: a.paste(fruit(True),4,7)
                else:
                    for x,y in [(7,14),(16,10)]:
                        a.oval(x,y,4,4,8);a.oval(x,y,3,3,57);a.oval(x-1,y-1,2,2,58)
                        a.dot(x-2,y-1,23);a.line(27,x-1,y-4,x+1,y-4)
            parts.append(a)
    return strip(parts)


def flowers():
    parts=[]
    for col in [58,12,44,61]:
        a=Art(24,24)
        a.oval(12,20,10,2,41);a.oval(12,18,10,2,25);a.line(29,5,17,18,17)
        for x,y in [(6,14),(17,14),(9,15),(14,15),(12,14)]:
            a.oval(x,y,4,4,1);a.oval(x,y-1,3,3,col);a.line(col+1,x-1,y-3,x+1,y)
        a.oval(12,11,4,3,13);a.oval(12,10,3,2,15)
        a.oval(12,7,2,3,14);a.line(23,12,4,12,9)
        parts.append(a)
    return strip(parts)


def seasonal(src):
    # Remap only plant/grass ramps in the terrain, keeping paths and structures intact.
    img=src.convert('RGBA')
    parts=[]
    for palette in ([25,26,27,28,29,30,31], [10,11,12,13,14,15,22], [25,48,49,51,52,53,53]):
        colors={PALETTE[32+i]:PALETTE[c] for i,c in enumerate(palette)}
        tile=Art(*img.size)
        tile.im.putdata([colors.get(c,c) for c in (img.get_flattened_data() if hasattr(img,'get_flattened_data') else img.getdata())])
        parts.append(tile)
    return strip(parts)


if __name__=='__main__':
    records={}
    cove=lagoon()
    pixel=OUT.parents[1]/'pixel'
    for name,art,count,anchor,role in [
        ('cove',cove,1,[0,0],'terrain and pavilion, see world.js for collision'),
        ('cove-seasons',seasonal(cove.im),3,[0,0],'cove summer to winter'),
        ('yard-seasons',seasonal(Image.open(pixel/'island/yard.png')),3,[0,0],'yard summer to winter'),
        ('ground-seasons',seasonal(Image.open(pixel/'assets/ground.png')),3,[0,0],'beach summer to winter'),
        ('seasonal',icons(),9,[8,8],'inventory and time'),
        ('plants',plants(),8,[12,20],'tomato and pumpkin'),
        ('lights',flowers(),4,[12,20],'floating lanterns in season order'),
        ('lamps',strip([lantern(58),lantern(12)]),2,[8,0],'hanging lanterns'),
    ]:
        w,h=art.im.width//count,art.im.height
        alpha=w!=480
        for i in range(count):
            cell=art.im.crop((i*w,0,(i+1)*w,h))
            assert cell.getbbox() and {c for _,c in cell.getcolors(65)} <= {*PALETTE,(0,0,0,0)}
            assert cell.getchannel('A').getextrema()==((255,255) if not alpha else (0,255))
        art.im.save(OUT/(name+'.png'),optimize=True)
        records[name]=dict(cell=[w,h],frames=count,anchor=anchor,alpha=alpha,role=role,
            source='Local procedural pixel art, p4/art/build.py with pixel/art primitives, 2026-12-15',
            license='Original project assets, no third-party art',technical_checks_passed=True)
    manifest=dict(status='P4 accepted 2026-12-15',palette='../../pixel/art/palette.gpl',assets=records)
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    print('PASS',len(records),'P4 sheets')
