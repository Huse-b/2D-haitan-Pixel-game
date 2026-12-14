"""Hand-placed pixel clusters. Feet end on row 43 for both actors."""

from brush import Art, strip

# Shared ink, hair, skin and cotton. Dots in the patterns are fully transparent.
COLORS = {
    "k": 0,
    "h": 1,
    "b": 9,
    "r": 10,
    "a": 11,
    "y": 13,
    "g": 14,
    "l": 15,
    "p": 4,
    "s": 6,
    "t": 7,
    "c": 59,
    "w": 53,
    "R": 57,
    "F": 58,
    "q": 24,
    "d": 41,
    "m": 43,
    "u": 55,
    "v": 46,
    "z": 26,
    "j": 30,
}
HAT = """
.......kkkkkkkk.......
.....kkggggggggkk.....
....kglglglggggyyk....
....kgggggggygyyyk....
...kgygygygyyyayyak...
...kRRFFFFFRRRRRRRk...
..kggggggggggggggyyk..
.kglggglggglgggygyyak.
kygygyyyyyyyyyyyyyaaak
.kkkaaaaaaaaaarrrrkkk.
...kkkkkkkkkkkkkkkk...
"""
FACE = """
..kkkkkkkkkkkk..
.kbbrrrbbbbbbhk.
.khbbbrbhbbbhhk.
.khbbhhpphbhhhk.
.khhppsssspphhk.
.kkhttssttsskhk.
ksbtkktsttkkthsk
kphtkktsttkkthpk
.kbtccttttcctbk.
..kpsstkkttspk..
...kkpssssskk...
.....kkppkk.....
"""
BRAID = """
.......kkkkk......
.....kkbrrrbk.....
.....kbrbhhhk.....
.....khhbbbhk.....
....kkkRRRRkkk....
...kbrbbbbbbbhk...
..kbbrrrbbbrrbhk..
.kbrrbbbhbhbbbbhk.
.khbbbhpshphhbhhk.
.khhhpsstttsshhhk.
.khbsttttttttshhk.
.khbtkktsttkkthhk.
.khbtkktsttkkthhk.
.khtccsttttsccthk.
.khpssttkktttspbk.
..khkpsttttspkhhk.
..khhkkppppkkhbhk.
..kkbhkhhhhhhkhk..
....kkk......kk...
"""
FLOWER = """
..RR.RR.
.RccRFFR
RFcFFFR.
.RFyglFR
RFFygFcR
.RFRRcFR
..RR.RR.
"""
OVERALLS = """
...kkppkk...
.kkwwRRwwkk.
kwwmRRRRmwwk
kvwmwRRwmwvk
kqmdwwwwdmqk
..kmuummmk..
..kmdggdmk..
..kmmddmmk..
..kddddddk..
.kbmmbbmmbk.
.kdmdkkdmdk.
.ksppkkpssk.
khrrbkkbrrhk
kkkkkkkkkkkk
"""
APRON = """
..kkpsspkk..
.kwwkttkwwk.
kwwzwkkwzwwk
kvwzwwwwzwvk
.kqzvvvvzqk.
..kzvvvvzk..
..kzzvvzzk..
..kzvvvvzk..
.kqzzzzzzqk.
.kqqqqqqqqk.
.ksppkkpssk.
.ksppkkpssk.
khrrbkkbrrhk
kkkkkkkkkkkk
"""


def character(clerk, pose):
    art = Art(32, 48)
    y = 30
    # Back arm stays on the far side of the apron. The free arm rotates out.
    for side, x in enumerate((9, 19)):
        if side == 1 and pose > 1:
            continue
        art.stamp(
            x,
            y + 4,
            """
            .kkk
            ktpk
            ktsk
            kspk
            .kk.
        """,
            COLORS,
            bool(side),
        )
    art.stamp(10, y, APRON if clerk else OVERALLS, COLORS)
    head = Art(32, 32)
    if clerk:
        head.stamp(7, 12, BRAID, COLORS)
        head.stamp(16, 17, FLOWER, COLORS)
    else:
        head.stamp(8, 19, FACE, COLORS)
        head.stamp(5, 11, HAT, COLORS)
    if pose == 1:
        for x in (12, 18):
            head.box(x, 23 if clerk else 25, x + 1, 23 if clerk else 25, 7)
    art.paste(head, 0, 1 if pose == 1 else 0)
    if pose > 1:
        if pose == 2:
            art.stamp(
                21,
                29,
                """
                ....kk.
                ...kttk
                ..ktssk
                .ktspk.
                kvspk..
                kwwk...
                .kk....
            """,
                COLORS,
            )
        else:
            art.stamp(
                21,
                23,
                """
                ..k.k..
                .ktktk.
                .ktttk.
                ktttsk.
                .ktspk.
                ..ksk..
                ..ksk..
                .ktpk..
                .ktpk..
                kwvk...
                kwwk...
                .kk....
            """
                if pose == 3
                else """
                .....k.k.
                ....ktktk
                ....ktttk
                ...ktttsk
                ....ktspk
                ....kspk.
                ...kssk..
                ..ktpk...
                .ktpk....
                kwvk.....
                kwwk.....
                .kk......
            """,
                COLORS,
            )
    return art


ICON = dict(COLORS, o=12, O=5, A=60, D=56, i=51, G=28, B=42, L=54, V=45)
RADISH = """
..........qqq...
..qqqq..qqjjq...
..qjjGqqjGGzq...
...qGjzqGGzq....
....qqzqzqq.....
.....kqzqkk.....
...kkRFFFRRk....
...kFwAcFFRDk...
..kRcAcFFFRDk...
..kRFFFFFRRDk...
..kDFFRRRDDAk...
...kDRRDAAwk....
....kkwwwkk.....
......kwk.......
......kk........
"""
SHELL = """
.....kkkkk......
...kkwwwwwkk....
..kwAttAttAwk...
.kwtcwtcwtctwk..
.kwwAcwcwAcwwk..
kwAwwctctcwwAwk.
kwccAtAcAtAccwk.
.kAFctAcAtcFAk..
.kcAFcAcAcFAck..
..kAcFcFcFcAk...
...kkAFFFkkk....
....kAtttAk.....
....kkkkkkk.....
"""
FISH = """
.........kkk....
........kVuk....
......kkBudkk...
.kk..kBuLLuBBk..
.kukkVLuVVVddkk.
.kuVVuVVVwwkwwk.
.kdVVBmViwkkkwk.
.kukkBdmuiiAkk..
.kk..kkwwwwk....
.......kBBk.....
........kk......
"""
CAN = """
.........kkkk...
........kLuuBk..
.......kLk..kBk.
.......kuk..kuk.
.kk....kkkkkkkk.
kttk..kLLuuuuBk.
kookk.kuuuummBk.
.kkuk.kmmmkmmBkk
..kLuukuuiimuBBk
...kLuuuiiiuuBBk
....kmmuuiiuuBk.
.....kBmmmmmmBk.
......kBBBBBBk..
.......kkkkkk...
"""
SEEDS = """
...kkkkkkkkkk...
...kgggggggak...
...kaaaaaaaok...
...kwwwwwwwtk...
...kwqqwqqwtk...
...kwqGqjqwtk...
...kwwqzqwwtk...
...kwkRFkkwtk...
...kwkFFRkwtk...
...kwwkkkwwtk...
...ktttttttsk...
...kyyyyyyyok...
...kkkkkkkkkk...
"""
COCO = """
....kk..........
....kFkk..kk....
.....kRk.kFk....
.....kFk.kckkk..
....kkRkkRRygk..
...kwwwwwwRFkk..
..kjGzzzzGjRzk..
.kjGjjGGjjGGzqk.
.kGjwjjjjjGGzqk.
.kGjjjjjjGGzzqk.
.kGjjjjGGGzzqqk.
..kzGGGGzzzqqk..
...kzzzzzqqqk...
....kkkkkkkk....
"""


def icon(glyph):
    art = Art(16, 16)
    art.stamp(0, (16 - len(glyph.strip().splitlines())) // 2, glyph, ICON)
    return art


def plant(stage):
    art = Art(16, 16)
    art.oval(8, 12, 5 if stage > 1 else 3, 1, 9)
    if stage == 0:
        art.stamp(
            5,
            9,
            """...ka.
.kaagk
.kggak
..kkk.""",
            ICON,
        )
    elif stage == 1:
        art.stamp(
            3,
            6,
            """
            ......qqqq
            .qqqqqjjzq
            .qjjzqGzq.
            ..qGzqzq..
            ...qqzq...
            ....qGq...
            ....qqq...
        """,
            ICON,
        )
    elif stage == 2:
        art.stamp(
            1,
            3,
            """
            .....qqq....q.
            ..q..qjq..qqjq
            .qjq.qGzqqjGzq
            .qGGqqjzqjGzq.
            ..qjGqGqGGzq..
            ...qGqzzqqq...
            .qqqqqzqzzqqq.
            qjjGzqzqGGjjjq
            .qqqzqzqqqqqq.
            ....qzzq......
            ....qqqq......
        """,
            ICON,
        )
    else:
        art.stamp(0, 0, RADISH, ICON)
    return art


def build():
    strip(character(False, i) for i in range(2)).export("player")
    strip(character(True, i) for i in (0, 1, 2, 3, 4, 3, 4, 2)).export("clerk")
    strip(icon(i) for i in (SEEDS, CAN, RADISH, SHELL, FISH, COCO)).export("items")
    strip(plant(i) for i in range(4)).export("radish")
