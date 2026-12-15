"""P5 hand-placed pixels on the island's native grid. Run from any directory."""
import json
from pathlib import Path
import sys

OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT.parents[1] / 'pixel' / 'art'))
from brush import PALETTE, Art, strip
from island import frame, hero
from sprites import COLORS, FACE, SHELL, icon


def arm(a, x, y, u, v, light=7):
    for w, c in ((5, 0), (3, 6)):
        a.line(c, x, y, u, v, width=w)
    a.oval(u, v, 2, 2, 0)
    a.oval(u, v, 1, 1, light)


def mark(i):
    a = Art(32, 48)
    a.stamp(9, 30, """
    ....kkppkk....
    ..kkwwttwwkk..
    .kwwRwttwRwwk.
    kRRwRFwwFRwRRk
    kFFwFFwwFFwFFk
    .kkRFFggFFRkk.
    ..kRFFkgFFRk..
    ..kRFFFFFFRk..
    ..kwwwwwwwwk..
    ..kddddddddk..
    ..kmmmkkmmmk..
    ..ksppkkppsk..
    .khrrbkkbrrhk.
    .kkkkkkkkkkkk.
    """, COLORS)
    dx = [-1, -1, 0, 1][i] if i < 4 else 0
    y = 19 + int(i in (1, 4, 9))
    a.stamp(8+dx, y, FACE, dict(COLORS, t=6, s=5, p=3))
    # Red sun visor with a white stripe and a sun pin.
    a.stamp(6+dx, y-6, """
    ......kkkkkkkk......
    ....kkccFFFFFRkk....
    ...kccFFwwFFFFRRk...
    ...kFFFwggwFFFRRk...
    ...kFFFFwwFFFRRRk...
    ..kwwwwwwwwwwwwvvk..
    .kccFFFFFFFFFFFFRRk.
    kFFRRRRRRRRRRRRRRRRk
    .kkkkkkkkkkkkkkkkkk.
    """, COLORS)
    if i < 4:
        # The visor hand follows his gaze. Other hand rests on his hip.
        arm(a, 10, 34, 8+dx, y+5, 6)
        arm(a, 22, 34, 21, 38, 6)
        a.line(6, 8+dx, y+4, 11+dx, y+4)
        if i == 1:
            for x in (12,18):
                a.line(6, x+dx, y+6, x+dx+1, y+6)
    else:
        arm(a, 10, 34, 9, 38, 6)
        u, v = [(25,32),(26,26),(28,24),(25,23),(28,25),(25,31)][i-4]
        arm(a, 22, 34, u, v, 6)
        if i not in (4,9):
            a.stamp(u-2, v-3, '.k.k.\nksksk\nksssk\n.kssk\n..kk.', COLORS)
        a.line(0, 14, y+9, 17, y+9)
        a.line(53,15,y+9,16,y+9)
    return a


def milo(i):
    a = Art(32, 48)
    # Kneeling, both sandals planted. He leans into each tap of the spade.
    dy = [1,2,3,4,3,2, 3,2,1,0, 1,0,-1,0,-1,1][i]
    dx = max(0,dy-1)
    for x in (12,20):
        frame(a,x-3,39,6,5,[0,11]); a.line(14,x-2,41,x+1,41)
    frame(a,10,37,12,5,[0,41,43])
    frame(a,10+dx,29+dy,12,11-dy,[0,25,46])
    a.line(53,12+dx,36+dy//2,19+dx,36+dy//2)
    a.line(25,12+dx,37+dy//2,19+dx,37+dy//2)
    up = i>=10
    arm(a,11+dx,34+dy, [7,6,4,5,4,7][i-10] if up else 10+dx,
        [32,27,26,28,25,31][i-10] if up else 38+dy//2)
    hair = dict(COLORS, h=10, b=11, r=13)
    a.stamp(8+dx,20+dy,FACE,hair)
    a.stamp(6+dx,13+dy,"""
    .......kkkkkk.......
    .....kkggggyykk.....
    ....kgllgggyyyak....
    ...kggggggyyyyaak...
    ...kgggygygyyyyak...
    ...kqzzvvvvvvzzqk...
    ..kqzzzvvvvvvzzqqk..
    .kglglgggggggyyyyak.
    kgggggggygyyyyyyaaak
    .kkaaaaaaaaaaaaarkk.
    ...kkkkkkkkkkkkkk...
    """, hair)
    if up:
        for x in (12,18):
            a.line(7,x,27,x+1,27)
            a.line(0,x-1,27+dy,x,26+dy,x+1,26+dy,x+2,27+dy)
        a.box(15,29+dy,16,30+dy,57)
    if i < 6:
        a.line(7,12+dx,26+dy,19+dx,26+dy)
        u,v = [(23,32),(24,34),(25,36),(25,38),(25,37),(24,35)][i]
    elif up:
        u,v = [(25,32),(25,28),(25,24),(25,26),(25,23),(24,32)][i-10]
    else:
        u,v = 24,38-(i-6)
    # A little red spade, blade down when digging and up for a cheer.
    sign = -1 if up else 1
    a.line(0,u-2,v-3*sign,u+4,v+4*sign,width=3)
    a.line(13,u-2,v-3*sign,u+4,v+5*sign)
    t=v+3*sign
    a.poly(58,(u,t),(u+4,t-3*sign),(u+6,t+sign),(u+5,t+2*sign),(u+2,t+2*sign),edge=0)
    a.dot(u+3,t,59)
    arm(a,21+dx,34+dy,u,v)
    return a


def visitor(i):
    # Face the other character throughout, including the return wave.
    a = hero('up', hand=[0,2,3,3,2,0, 1,3,5,6,4,2][i])
    if i < 6:
        x,y=[(25,34),(27,30),(28,26),(26,25),(28,27),(26,32)][i]
        arm(a,23,34,x,y)
    else:
        x,y=[(22,37),(23,39),(24,40),(24,40),(23,38),(22,37)][i-6]
        arm(a,22,34,x,y)
    return a


def lookout():
    back,front=Art(64,96),Art(64,96)
    back.oval(32,90,30,4,17)
    for x,d in [(12,-4),(46,4)]:
        for w,c in [(7,8),(5,10),(3,12)]:
            back.line(c,x,53,x+d,90,width=w)
        back.line(20,x-2,63,x+d-2,88)
        frame(back,x+d-4,87,9,5,[8,10,17])
    for x,u in [(10,48),(48,10)]:
        back.line(8,x,83,u,63,width=5); back.line(11,x,83,u,63,width=3)
    for x in [32,44]:
        back.line(8,x,60,x+7,92,width=4); back.line(18,x,60,x+7,92,width=2)
    for j in range(5):
        frame(back,33+j,63+j*6,13,4,[8,12]); back.line(21,34+j,64+j*6,44+j,64+j*6)
    frame(back,8,15,48,44,[8,11,18,9,24])
    for x in (9,50):
        frame(back,x,19,5,38,[8,11,13]); back.line(21,x+1,20,x+1,55)
    for y in range(44,57,4):
        back.box(13,y,50,y+2,10); back.line(17,13,y,50,y)
    frame(back,3,55,58,8,[8,9,11]); back.line(21,5,56,59,56)
    # Canvas shade with alternating stripes and a scalloped edge.
    back.poly(8,(0,18),(10,5),(53,5),(63,18),(63,22),(0,22))
    for j in range(7):
        red=j%2==0
        c,hi,lo=(58,59,57) if red else (53,23,51)
        x=1+j*9; u=11+6*j
        back.poly(c,(u,6),(u+5,6),(min(x+8,62),18),(x,18))
        back.line(hi,u+1,7,x+1,17,width=2)
        back.box(x,19,min(x+7,62),21,lo)
        back.box(x+1,21,x+6,22,8); back.line(lo,x+2,21,x+5,21)
    frame(back,9,3,46,5,[8,11,13]); back.line(21,11,4,52,4)
    # Separate rail: shoulders and waving hands clear the upper beam.
    for x in (4,16,28,40,52):
        frame(front,x,47,5,12,[8,11,13]); front.line(21,x+1,48,x+1,55)
    frame(front,1,48,61,5,[8,11,18]); front.line(21,2,49,60,49)
    for x in (3,54):
        frame(front,x,44,6,6,[8,12,21])
    for r,c in [(9,8),(8,57),(7,53)]: front.oval(15,54,r,r,c)
    front.box(12,46,18,62,58); front.box(7,51,23,57,58)
    front.line(59,8,51,22,51); front.line(23,13,47,17,47)
    front.oval(15,54,4,4,8); front.oval(15,54,3,3,10); front.line(18,12,54,18,54)
    return strip([back,front])


def flag(i):
    a=Art(24,24)
    frame(a,2,2,3,22,[8,21]); a.oval(3,2,2,2,8); a.oval(3,2,1,1,14)
    for x in range(5,23):
        y=5+[0,-1,-2,0,1,1,0,-1][((x-5)//3-2*i)%8]
        h=11-max(0,x-17)*2
        a.line(56,x,y,x,y+h)
        if h>1: a.line(58 if y<6 else 57,x,y+1,x,y+h-1)
        if h>7: a.line(53,x,y+4,x,y+6)
    return a


def sandcastle(strong):
    a=Art(44,36)
    a.oval(22,31,21,4,17); a.oval(21,30,20,4,19)
    def turret(x,y,w,h):
        frame(a,x,y+3,w,h-3,[10,17,19]); a.line(21,x+2,y+4,x+2,y+h-2)
        a.box(x+w-4,y+4,x+w-2,y+h-2,16)
        a.line(18,x+w-4,y+5,x+w-4,y+h-3)
        for dx in (0,(w-3)//2,w-3):
            frame(a,x+dx,y,4,5,[10,21]); a.line(23,x+dx+1,y+1,x+dx+2,y+1)
        a.box(x+1,y+4,x+w-2,y+5,20); a.line(16,x+1,y+6,x+w-2,y+6)
        mid=x+w//2
        a.box(mid-1,y+8,mid+1,y+11,16); a.line(9,mid,y+8,mid,y+10)
    turret(14,2 if strong else 6,16,22 if strong else 18)
    frame(a,8,18,28,14,[10,17,20]); a.line(22,10,19,33,19)
    if strong:
        for x in range(12,32,5): frame(a,x,15,4,5,[10,22])
        for x in (6,33): a.oval(x,27,6,5,16)
    for x in (4,29): turret(x,12 if strong else 16,11,20 if strong else 16)
    for r,c in ((6,22),(5,16),(4,9)):
        a.oval(22,27,r,r,c); a.box(22-r,27,22+r,31,c)
    for x,y in [(5,32),(15,24),(11,29),(29,32),(16,31),(35,30),(36,27),(25,14),(18,13),(25,21)]:
        a.line(17,x,y,x+1,y); a.dot(x,y-1,22)
    return a


def tokens():
    flag=Art(16,16); star=Art(16,16); medal=Art(16,16)
    frame(flag,3,1,3,15,[8,13]); flag.oval(4,2,2,2,8); flag.dot(4,2,15)
    flag.poly(58,(5,2),(15,6),(5,11),edge=56); flag.line(59,6,3,11,5); flag.box(7,5,8,7,53)
    star.poly(13,(8,0),(10,5),(15,6),(11,10),(12,15),(8,12),(3,15),(4,10),(0,6),(6,5),edge=9)
    star.line(15,3,7,7,7,8,3); star.box(7,8,9,9,12); star.dot(8,7,53)
    for x in (3,9): frame(medal,x,7,5,9,[56,58]); medal.dot(x+2,15,59)
    for r,c in [(6,8),(5,14),(4,12),(3,15)]: medal.oval(8,6,r,r,c)
    medal.box(6,5,10,8,10); medal.dot(8,8,14)
    for x in (6,8,10): medal.dot(x,4,10)
    medal.line(53,4,3,6,1)
    return strip([flag,icon(SHELL),star,medal])


def crab(i):
    a=Art(16,12)
    for x in (5,10):
        a.oval(x,4,2,2,8); a.oval(x,4,1,1,53); a.dot(x,4,0)
    a.oval(8,7,6,3,56); a.oval(8,7,5,2,58); a.line(59,5,6,10,6)
    for x in (2,13):
        y=6-i if x==13 else 6
        a.oval(x,y,2,2,56); a.oval(x,y,1,1,59); a.dot(x,y-1,56)
    return a


def portraits():
    out=[]
    for parent in (mark(6),milo(12)):
        tile=Art(32,32); tile.oval(16,16,15,15,48); tile.oval(16,16,14,14,51)
        tile.paste(parent,0,-10); out.append(tile)
    return strip(out)


if __name__=='__main__':
    records={}
    for name,art,n,anchor,role in [
        ('mark',strip(mark(i) for i in range(10)),10,[16,44],'lookout 0–3, wave 4–9'),
        ('milo',strip(milo(i) for i in range(16)),16,[16,44],'pat 0–5, look up 6–9, cheer 10–15'),
        ('visitor',strip(visitor(i) for i in range(12)),12,[16,44],'hero wave 0–5, pat 6–11'),
        ('tower',lookout(),2,[32,92],'back, front railing'),
        ('flag',strip(flag(i) for i in range(4)),4,[3,23],'tower flag'),
        ('castle',strip(sandcastle(i) for i in (False,True)),2,[22,32],'base, reinforced'),
        ('tokens',tokens(),4,[8,15],'pennant, shell, star, badge'),
        ('crab',strip(crab(i) for i in range(3)),3,[8,10],'castle door'),
        ('friends',portraits(),2,[16,16],'Mark and Milo in dialogues and journal'),
    ]:
        w,h=art.im.width//n,art.im.height
        peak=0
        for i in range(n):
            cell=art.im.crop((i*w,0,(i+1)*w,h))
            colors={c for _,c in cell.getcolors(65)}
            assert cell.getbbox() and colors <= {*PALETTE,(0,0,0,0)} and (0,0,0,0) in colors
            peak=max(peak,len(colors)-1)
            if h==48:
                assert cell.getbbox()[3]==44 and peak<=24,(name,i,cell.getbbox(),peak)
        art.im.save(OUT/(name+'.png'),optimize=True)
        records[name]=dict(cell=[w,h],frames=n,anchor=anchor,alpha=True,role=role,peak_colors=peak,
            source='P5 original pixel clusters with pixel/art primitives and character bases, 2026-12-15',
            license='Original project assets, no third-party art',technical_checks_passed=True)
    manifest=dict(status='P5 local playtest',palette='../../pixel/art/palette.gpl',assets=records)
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('PASS',len(records),'P5 sheets')
