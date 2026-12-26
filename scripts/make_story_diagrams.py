"""THE STORY MAP'S EIGHT DIAGRAMS, one for each Explore stop but the photo, written as SVG into docs/.

Drawn 400 px wide, the width of the story map's narrative column on a laptop, with no text smaller than 16 px, so each
reads where it stands; View larger enlarges it. The hospitals near the line are drawn from this repository's own files:
each hospital's ground is DeltaDTM's cell containing it, as Sample raster reads it, set against the 2100 level the fifth
workflow computes at Manila's gauge. The script stops if it does not reproduce the counts the workflows give.

    python3 scripts/make_story_diagrams.py
"""
import csv
import math
from pathlib import Path
from xml.sax.saxutils import escape

import rasterio

REPO = Path(__file__).resolve().parent.parent
DOCS = REPO / 'docs'

# THE 2100 LEVEL AT MANILA'S GAUGE, as the fifth workflow computes it: DTU25MSS less EGM2008 at the gauge, the shift from
# 1993-2012 to 1995-2014 the gauge's own record gives, and AR6's median rise (SSP2-4.5, with vertical land motion).
MSS_M, EGM_M, SHIFT_M, RISE_M = 43.93684, 43.00922, 0.02935, 1.124
SEA_M = MSS_M - EGM_M
LEVEL_M = SEA_M + SHIFT_M + RISE_M
ERROR_M = 0.45  # DeltaDTM's mean absolute error against airborne laser surveys

W = 400
INK, MUTED, BLUE, PALE, LINE, PAPER = '#1a1a1a', '#4a4a4a', '#0b4f8a', '#dbe8f5', '#8a8a8a', '#ffffff'
FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"


def text(x, y, words, size=16, weight=400, fill=INK, anchor='start'):
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}">{escape(words)}</text>')


def lines(x, y, rows, size=16, weight=400, fill=INK, step=None, anchor='start'):
    step = step or round(size * 1.35)
    return ''.join(text(x, y + i * step, r, size, weight, fill, anchor) for i, r in enumerate(rows)), y + len(rows) * step


def svg(height, title, desc, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {height}" width="{W}" height="{height}" '
            f'role="img" aria-labelledby="t d" font-family="{FONT}">'
            f'<title id="t">{escape(title)}</title><desc id="d">{escape(desc)}</desc>'
            f'<rect width="{W}" height="{height}" fill="{PAPER}"/>{body}</svg>\n')


def ground_under_hospitals():
    """Each Manila hospital's ground, the DeltaDTM cell containing it."""
    with open(REPO / 'data/non-commercial/hospitals-doh-registry-manila.csv', newline='', encoding='utf-8') as f:
        hospitals = list(csv.DictReader(f))
    with rasterio.open(REPO / 'data/deltadtm-manila.tif') as grid:
        band = grid.read(1)
        ground = []
        for h in hospitals:
            row, col = grid.index(float(h['longitude']), float(h['latitude']))
            ground.append(float(band[row, col]))
    return ground


def nine_questions():
    asks = [
        ('Which gauge’s projection applies', 'to each hospital, and how far?', 'All 75: Manila’s, 1.3 to 12.0 km'),
        ('How much will the sea rise', 'at that gauge by 2100?', '1,124 mm, 520 mm of it the land'),
        ('Which hospitals stand on ground', 'below the 2100 sea level?', '6 of 75; 17 too close to call'),
        ('What do the gauges’ own records', 'say about the AR6 baseline?', '29 mm at Manila, 8 at Surigao'),
        ('Where is Manila’s ground', 'below the 2100 level?', 'Level 2.08 m above the geoid'),
        ('Where is Surigao’s ground', 'below its 2100 level?', 'Level 1.74 m; its 4 stand higher'),
        ('How much faster does the sea rise', 'at Manila than at Surigao?', 'Gauges 10.86 mm a year; AR6 5.79'),
        ('How does Manila’s projected rise', 'grow, decade by decade?', 'By 2100, 932 to 1,329 mm by scenario'),
        ('How much open water does the satellite', 'see within 500 m of each hospital?', 'Some at 44 of 75; over a tenth at 3'),
    ]
    body, y = '', 28
    body += text(20, y, 'One question, nine workflows', 20, 700); y += 30
    t, y = lines(20, y, ['Read from the same files: AR6’s projections,', 'PSMSL’s gauge records, the registry’s',
                          'hospitals, and three height grids.'], 16, fill=MUTED)
    body += t; y += 8
    for i, (a, b, said) in enumerate(asks, 1):
        body += f'<rect x="16" y="{y}" width="{W - 32}" height="96" rx="6" fill="{PAPER}" stroke="{LINE}" stroke-width="1.5"/>'
        body += f'<circle cx="40" cy="{y + 26}" r="14" fill="{BLUE}"/>' + text(40, y + 32, str(i), 16, 700, PAPER, 'middle')
        body += text(64, y + 26, a, 16, 600) + text(64, y + 48, b, 16, 600)
        body += text(64, y + 78, said, 16, 400, BLUE)
        y += 106
    return svg(y + 10, 'One question, nine workflows',
               'Nine numbered questions, each answered by one workflow from the same files. ' +
               ' '.join(f'{i}. {a} {b} {said}.' for i, (a, b, said) in enumerate(asks, 1)), body)


def one_ruler():
    top, bottom = 90, 560
    scale = (bottom - top) / 2.4  # metres 0 to 2.4 above the geoid
    at = lambda m: bottom - m * scale
    body = text(20, 28, 'One ruler at Manila’s gauge', 20, 700)
    t, _ = lines(20, 54, ['Heights above the geoid, in metres'], 16, fill=MUTED)
    body += t
    x = 70
    body += f'<line x1="{x}" y1="{at(0)}" x2="{x}" y2="{at(2.4)}" stroke="{INK}" stroke-width="2"/>'
    for m in (0, 0.5, 1.0, 1.5, 2.0):
        body += f'<line x1="{x - 8}" y1="{at(m):.1f}" x2="{x}" y2="{at(m):.1f}" stroke="{INK}" stroke-width="2"/>'
        body += text(x - 14, at(m) + 6, f'{m:.1f}', 16, 400, INK, 'end')
    # The rise, as a band from the baseline to the 2100 level.
    base, level = SEA_M + SHIFT_M, LEVEL_M
    body += f'<rect x="{x + 2}" y="{at(level):.1f}" width="{W - x - 22}" height="{at(base) - at(level):.1f}" fill="{PALE}"/>'
    marks = [
        (0.0, 'The geoid: where the sea', 'would rest under gravity alone', INK),
        (SEA_M, f'Average sea, 1993–2012: {SEA_M:.2f}', 'DTU25MSS less EGM2008', INK),
        (base, f'AR6 baseline, 1995–2014: {base:.2f}', f'+{SHIFT_M * 1000:.0f} mm, from the gauge’s record', INK),
        (level, f'Sea projected for 2100: {level:.2f}', f'+{RISE_M:.2f} m, AR6’s median rise', BLUE),
    ]
    for m, a, b, colour in marks:
        y = at(m)
        body += f'<line x1="{x}" y1="{y:.1f}" x2="{W - 20}" y2="{y:.1f}" stroke="{colour}" stroke-width="2.5"/>'
        # Labels above their line, except the baselines, which sit close together, one above and one below.
        dy = -32 if m != SEA_M else 22
        body += text(x + 12, y + dy, a, 16, 600, colour) + text(x + 12, y + dy + 20, b, 16, 400, MUTED)
    lowest = 1.597
    y = at(lowest)
    body += f'<circle cx="{W - 44}" cy="{y:.1f}" r="7" fill="{INK}"/>'
    body += text(W - 56, y + 6, f'Lowest hospital’s ground: {lowest:.2f}', 16, 600, INK, 'end')
    foot, _ = lines(20, bottom + 40, ['A height compares with another only once both', 'are measured from the same surface.'],
                    16, fill=MUTED)
    return svg(bottom + 88, 'One ruler at Manila’s gauge',
               f'A vertical ruler of heights above the geoid at Manila’s gauge, in metres: the geoid at 0; the average sea of '
               f'1993–2012 at {SEA_M:.2f}; the AR6 baseline of 1995–2014 at {base:.2f}, {SHIFT_M * 1000:.0f} mm higher, from '
               f'the gauge’s record; and the sea projected for 2100 at {level:.2f}, the median rise of {RISE_M:.2f} m above '
               f'the baseline, shaded. The lowest hospital’s ground, {lowest:.2f}, is below the 2100 line.', body + foot)


def near_the_line(ground):
    margins = sorted(g - LEVEL_M for g in ground)
    below = sum(1 for m in margins if m < 0)
    close = sum(1 for m in margins if abs(m) <= ERROR_M)
    assert (len(margins), below, close) == (75, 6, 17), (len(margins), below, close)
    shown = [m for m in margins if m <= 1.0]
    beyond = len(margins) - len(shown)
    lo, hi = -0.6, 1.0
    left, right = 40, W - 24
    at = lambda m: left + (m - lo) / (hi - lo) * (right - left)
    top = 150
    body = text(20, 28, 'The hospitals near the line', 20, 700)
    t, _ = lines(20, 56, [f'Ground less the 2100 level at Manila, in', f'metres: {below} below it, and {close} within the',
                          f'ground’s typical error, {ERROR_M} m, of it.'], 16, fill=MUTED)
    body += t
    band_h = 26 + 15 * 13
    body += f'<rect x="{at(-ERROR_M):.1f}" y="{top - 10}" width="{at(ERROR_M) - at(-ERROR_M):.1f}" height="{band_h}" fill="{PALE}"/>'
    body += f'<line x1="{at(0):.1f}" y1="{top - 10}" x2="{at(0):.1f}" y2="{top + band_h - 10}" stroke="{BLUE}" stroke-width="2.5"/>'
    # Each hospital a dot, stacked where they crowd, in bins of 0.1 m that stop at the line, so a dot below it is drawn
    # left of it and one above it right of it.
    stacks = {}
    for m in shown:
        b = math.floor(m / 0.1)
        n = stacks.get(b, 0)
        stacks[b] = n + 1
        cx, cy = at(b * 0.1 + 0.05), top + band_h - 24 - n * 15
        body += (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="6.5" fill="{BLUE if m < 0 else PAPER}" '
                 f'stroke="{BLUE if m < 0 else INK}" stroke-width="1.8"/>')
    axis = top + band_h
    body += f'<line x1="{left}" y1="{axis}" x2="{right}" y2="{axis}" stroke="{INK}" stroke-width="2"/>'
    for m in (-0.5, 0, 0.5, 1.0):
        body += f'<line x1="{at(m):.1f}" y1="{axis}" x2="{at(m):.1f}" y2="{axis + 8}" stroke="{INK}" stroke-width="2"/>'
        body += text(at(m), axis + 28, f'{m:+.1f}' if m else '0', 16, 400, INK, 'middle')
    key = axis + 64
    body += f'<circle cx="32" cy="{key - 5}" r="6.5" fill="{BLUE}" stroke="{BLUE}" stroke-width="1.8"/>'
    body += text(46, key, 'Ground below the 2100 level', 16)
    body += f'<circle cx="32" cy="{key + 21}" r="6.5" fill="{PAPER}" stroke="{INK}" stroke-width="1.8"/>'
    body += text(46, key + 26, 'Ground above it', 16)
    body += f'<rect x="25" y="{key + 38}" width="14" height="14" fill="{PALE}"/>'
    body += text(46, key + 52, f'Within {ERROR_M} m of the line', 16)
    foot, end = lines(20, key + 90, [f'{beyond} more stand higher, up to {max(margins):.1f} m above', 'the level, and are not drawn.'],
                      16, fill=MUTED)
    return svg(end + 6, 'The hospitals near the line',
               f'A dot plot of Manila’s 75 hospitals by their ground less the 2100 level, from -0.6 to +1.0 m. {below} dots '
               f'are below zero, filled. A band from -{ERROR_M} to +{ERROR_M} m, DeltaDTM’s typical error, holds {close} '
               f'hospitals. {beyond} more stand higher than +1.0 m and are not drawn.', body + foot)


def how_the_level_is_built():
    steps = [
        ('Sample raster', ['DTU25MSS at the gauge, the average', 'sea of 1993–2012'], f'{MSS_M:.3f} m above the ellipsoid'),
        ('Sample raster', ['EGM2008 at the gauge, the geoid'], f'{EGM_M:.3f} m above the ellipsoid'),
        ('Apply ruleset', ['Rules the step writes, each', 'computing from the one before'],
         f'{MSS_M:.3f} − {EGM_M:.3f} = {SEA_M:.3f} m'),
        ('', ['+ the shift to 1995–2014, from the', 'gauge’s record (fourth workflow)'], f'+ {SHIFT_M:.3f} = {SEA_M + SHIFT_M:.3f} m'),
        ('', ['+ AR6’s median rise for 2100,', 'SSP2-4.5, with the land’s motion'], f'+ {RISE_M:.3f} = {LEVEL_M:.3f} m'),
        ('Contour lines, Clip raster', ['The ground below the level,', 'drawn over DeltaDTM'], '21,763 cells at Manila'),
    ]
    body = text(20, 28, 'How the 2100 level is built', 20, 700)
    t, y = lines(20, 54, ['At Manila’s gauge, step by step. Each step', 'can be opened in the fifth workflow.'], 16, fill=MUTED)
    body += t + ''
    y += 6
    for widget, said, value in steps:
        h = 34 + 21 * len(said) + 26 + (0 if not widget else 22)
        body += f'<rect x="16" y="{y}" width="{W - 32}" height="{h}" rx="6" fill="{PAPER}" stroke="{LINE}" stroke-width="1.5"/>'
        yy = y + 26
        if widget:
            body += text(30, yy, widget, 16, 700, BLUE)
            yy += 22
        t, yy = lines(30, yy, said, 16, step=21)
        body += t + text(30, yy + 10, value, 16, 600)
        y += h
        if widget != steps[-1][0]:
            body += f'<path d="M {W / 2} {y + 2} l 0 12 m -6 -6 l 6 6 l 6 -6" stroke="{INK}" stroke-width="2" fill="none"/>'
        y += 18
    return svg(y + 4, 'How the 2100 level is built',
               'Six boxes from top to bottom. Sample raster reads DTU25MSS at the gauge, ' + f'{MSS_M:.3f} m, and EGM2008, '
               f'{EGM_M:.3f} m, above the ellipsoid. Apply ruleset takes one from the other, {SEA_M:.3f} m, adds the shift to '
               f'1995–2014 from the gauge’s record, {SHIFT_M:.3f} m, and AR6’s median rise, {RISE_M:.3f} m, giving '
               f'{LEVEL_M:.3f} m. Contour lines and Clip raster draw the ground below it.', body)


def what_this_does_not_say():
    cards = [
        ('Not a flood map', ['Two numbers at each hospital. No tide,', 'surge, drain, pump or seawall is in it.']),
        ('One gauge for the whole city', ['Every hospital takes Manila’s gauge’s', 'projection, up to 12 km away.']),
        ('The ground is known to ±0.45 m', ['DeltaDTM’s typical error. 17 hospitals', 'stand within it of the line.']),
        ('The land’s sinking, assumed steady', ['The gauges show Manila sinking against', 'Surigao twice as fast as AR6 assumes.']),
    ]
    body = text(20, 28, 'What this does not say', 20, 700)
    y = 48
    for title, said in cards:
        h = 30 + 21 * len(said) + 16
        body += f'<rect x="16" y="{y}" width="{W - 32}" height="{h}" rx="6" fill="{PAPER}" stroke="{BLUE}" stroke-width="2"/>'
        body += text(30, y + 26, title, 16, 700, BLUE)
        t, _ = lines(30, y + 50, said, 16, step=21)
        body += t
        y += h + 12
    return svg(y + 4, 'What this does not say',
               'Four cards. ' + ' '.join(f'{t}: {" ".join(s)}' for t, s in cards), body)


def heights_on_a_coast():
    """THE WRITE-UP'S VERTICAL-DATUM DIAGRAM (docs/vertical-datums.svg), drawn again at the story map's width (the
    practitioner, 2026-12-15: "We also should include our diagram about tide gauges which are in the notes"). Drawn
    1200 px wide, its labels would read at 5 to 6 px in the story's column; the surfaces and heights are the same."""
    PURPLE, BROWN, GREY = '#5a2a8c', '#6b3d0c', '#555555'
    body = text(20, 28, 'Heights on a low coast', 20, 700)
    t, _ = lines(20, 54, ['What each height is measured from.', 'Not to scale: the gaps are stretched to be seen.'],
                 16, fill=MUTED)
    body += t
    top = 80
    # The surfaces, from the top: the sea projected for 2100, local mean sea, the geoid, the ellipsoid.
    proj, msl, geoid, ell = top + 70, top + 150, top + 230, top + 330
    # THE SHORE TO THE RIGHT of the labels: the seabed stays low under them, the ground rises past local sea at about x 310.
    land = f'M20 {msl + 62} C 180 {msl + 62}, 260 {msl + 30}, 310 {msl - 5} C 335 {msl - 22}, 355 {msl - 40}, {W - 20} {msl - 75}'
    body += f'<rect x="20" y="{msl}" width="300" height="{ell - msl}" fill="{PALE}"/>'
    body += f'<path d="{land} L{W - 20} {ell} L20 {ell} Z" fill="#efe4d2"/>'
    body += f'<path d="{land}" stroke="{BROWN}" stroke-width="4" fill="none"/>'
    body += f'<line x1="20" y1="{proj}" x2="{W - 20}" y2="{proj}" stroke="{BLUE}" stroke-width="3" stroke-dasharray="14 6"/>'
    body += f'<line x1="20" y1="{msl}" x2="{W - 20}" y2="{msl}" stroke="{BLUE}" stroke-width="3"/>'
    body += f'<line x1="20" y1="{geoid}" x2="{W - 20}" y2="{geoid}" stroke="{PURPLE}" stroke-width="3" stroke-dasharray="3 5"/>'
    body += f'<line x1="20" y1="{ell}" x2="{W - 20}" y2="{ell}" stroke="{GREY}" stroke-width="3" stroke-dasharray="12 7"/>'
    # LABELS CLEAR OF THE GAUGE, which stands out at sea on the left.
    lx = 84
    body += text(lx, proj - 10, 'Sea projected for 2100', 16, 700, BLUE)
    body += text(lx, msl - 10, 'Local mean sea, 1995–2014', 16, 700, BLUE)
    body += text(lx, geoid + 24, 'Geoid: the sea under', 16, 700, PURPLE) + text(lx, geoid + 44, 'gravity alone', 16, 400, PURPLE)
    body += text(lx, ell - 10, 'Ellipsoid (GNSS heights)', 16, 700, GREY)
    # The tide gauge in the water, and the offset it gives: geoid up to local mean sea.
    gx = 52
    body += f'<rect x="{gx - 6}" y="{msl - 40}" width="12" height="{ell - msl}" fill="#b0b0b0" stroke="{INK}" stroke-width="1.5"/>'
    body += f'<line x1="{gx + 22}" y1="{geoid - 4}" x2="{gx + 22}" y2="{msl + 4}" stroke="{INK}" stroke-width="2.5"/>'
    body += text(gx + 30, (geoid + msl) / 2 + 6, 'offset', 16, 700)
    body += text(gx - 12, msl - 48, 'Tide gauge', 16, 700)
    # A place on land: H above the geoid, which terrain models give; above local sea, H less the offset.
    px, py = 352, msl - 44
    body += f'<circle cx="{px}" cy="{py}" r="6" fill="{BROWN}" stroke="{PAPER}" stroke-width="1.5"/>'
    body += f'<line x1="{px + 18}" y1="{geoid - 4}" x2="{px + 18}" y2="{py + 4}" stroke="{BROWN}" stroke-width="2.5"/>'
    body += text(px + 8, (geoid + py) / 2 + 30, 'H', 20, 700, BROWN, 'end')
    body += text(px - 10, py - 14, 'A place', 16, 700, BROWN, 'end')
    y = ell + 40
    t, y = lines(20, y, ['A terrain model gives H, the ground above', 'the geoid: not above the sea.'], 16)
    body += t
    t, y = lines(20, y + 8, ['A projection is a rise above local mean sea,', 'which stands above the geoid by an offset:',
                             'the sea surface from satellites, and the', 'gauge’s record for 1995–2014.'], 16)
    body += t
    t, y = lines(20, y + 8, ['Above local sea = H − the offset. This place', 'is above today’s sea and below the', 'projected one.'], 16, 600)
    body += t
    return svg(y + 16, 'Heights on a low coast',
               'A cross-section of a low coast, not to scale. From the top: the sea projected for 2100; local mean sea '
               'level over 1995 to 2014, the AR6 baseline; the geoid, where the sea would rest under gravity alone; and '
               'the WGS84 ellipsoid, which satellite positioning measures from. A tide gauge stands in the water; the '
               'offset from the geoid up to local mean sea is marked beside it. On land, a place on the ground has H, its '
               'height above the geoid, which terrain models give. Its height above local sea is H less the offset. The '
               'place is above today\'s sea and below the projected one.', body)


def what_sentinel_2_sees():
    """WHAT SENTINEL-2 IS (the practitioner, 2026-12-25): two satellites on one orbit, its tiles in the UTM grid, its 13
    bands, and why band 11 finds open water. The two bars are the ninth workflow's own window: the median of the cells
    below the level, and of those above it."""
    body, y = '', 28
    body += text(20, y, 'What Sentinel-2 sees', 20, 700); y += 30
    t, y = lines(20, y, ['Two satellites of the Copernicus programme,', 'on one orbit, on opposite sides of the Earth:',
                          'between them, every five days at the equator.'], 16, fill=MUTED)
    body += t; y += 14
    # The orbit: a circle, the Earth inside, 2A and 2B opposite.
    cx, cy, r = W / 2, y + 70, 62
    body += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{LINE}" stroke-width="1.5" stroke-dasharray="5 4"/>'
    body += f'<circle cx="{cx}" cy="{cy}" r="34" fill="{PALE}" stroke="{BLUE}" stroke-width="1.5"/>' + text(cx, cy + 6, 'Earth', 16, 600, BLUE, 'middle')
    for x, name in [(cx - r, '2A'), (cx + r, '2B')]:
        body += f'<rect x="{x - 20}" y="{cy - 13}" width="40" height="26" rx="4" fill="{BLUE}"/>' + text(x, cy + 6, name, 16, 700, PAPER, 'middle')
    y = cy + r + 34
    body += text(20, y, 'Each scene, 290 km wide, is cut into tiles', 16, 600); y += 22
    body += text(20, y, 'of about 110 km in the UTM grid.', 16, 600); y += 14
    for i in range(3):
        x = 60 + i * 96
        fill = BLUE if i == 1 else PAPER
        body += f'<rect x="{x}" y="{y}" width="88" height="56" fill="{PALE if i == 1 else PAPER}" stroke="{BLUE if i == 1 else LINE}" stroke-width="1.5"/>'
    body += text(60 + 96 + 44, y + 25, '51PTS', 16, 700, BLUE, 'middle') + text(60 + 96 + 44, y + 46, 'Manila', 16, 400, BLUE, 'middle')
    y += 56 + 34
    body += text(20, y, '13 bands, blue to shortwave infrared:', 16, 600); y += 14
    for i in range(13):
        x = 20 + i * 28
        on = i == 11  # B1-B8, B8A, B9, B10, B11, B12: band 11 is the twelfth
        body += f'<rect x="{x}" y="{y}" width="24" height="24" rx="3" fill="{BLUE if on else PALE}"/>'
    y += 24 + 24
    t, y = lines(20, y, ['Band 11: 1.61 µm, 20 m cells. Water takes', 'in that light, so open water is the darkest', 'thing in the picture.'], 16)
    body += t; y += 10
    # The two bars: the medians of the window's water and land, as reflectance.
    for label, value in [('Open water', WATER_MEDIAN), ('Land', LAND_MEDIAN)]:
        width = max(2, (value + 0.1) / 0.3 * 230)
        body += text(20, y + 18, label, 16, 600) + f'<rect x="130" y="{y + 2}" width="{width:.1f}" height="22" fill="{BLUE}"/>'
        body += text(130 + width + 8, y + 19, f'{value:.2f}'.replace('-', '−'), 16, 400, MUTED)
        y += 34
    t, y = lines(20, y + 16, ['Median reflectance on 6 January 2025, from', 'the window over Manila. Bars start at −0.1.'], 16, fill=MUTED)
    body += t
    return svg(y + 14, 'What Sentinel-2 sees',
               'Two satellites, Sentinel-2A and 2B, on one orbit on opposite sides of the Earth, passing every five days at the '
               'equator between them. Each scene, 290 km wide, is cut into tiles of about 110 km in the UTM grid; Manila is on '
               'tile 51PTS. Thirteen bands from blue to shortwave infrared, band 11 at 1.61 µm with 20 m cells. In band 11 the '
               f'median reflectance over Manila on 6 January 2025 is {WATER_MEDIAN:.2f} for open water and {LAND_MEDIAN:.2f} for land.', body)


def finding_the_files():
    """HOW THE SATELLITE FILES ARE FOUND AND READ (the practitioner, 2026-12-25): the three steps the ninth workflow takes,
    and what each gives. The bytes are those read in Fieldwork gis-2's check, 5.6 MB in 14 requests."""
    steps_ = [('Find satellite products', ['A question becomes a product:', 'Sentinel-2 L2A on Earth Search.', 'No account is needed.']),
              ('Search a satellite catalog', ['The study area and a date give', 'one scene, its files listed.', 'Nothing is downloaded.']),
              ('Raster input', ['Only the window over Manila', 'is read from band 11: about', '5.6 MB of a 54.9 MB file.']),
              ('Clip raster, Sample a raster', ['The water cells, and the water', 'within 500 m of each hospital.'])]
    body, y = '', 28
    body += text(20, y, 'From a question to the cells', 20, 700); y += 34
    for i, (name, rows) in enumerate(steps_):
        h = 46 + len(rows) * 22
        body += f'<rect x="16" y="{y}" width="{W - 32}" height="{h}" rx="6" fill="{PAPER}" stroke="{LINE}" stroke-width="1.5"/>'
        body += text(32, y + 26, name, 16, 700, BLUE)
        t, _ = lines(32, y + 50, rows, 16, step=22)
        body += t
        y += h
        if i < len(steps_) - 1:
            body += f'<path d="M{W / 2} {y + 4} v18 m-7 -8 l7 8 l7 -8" fill="none" stroke="{INK}" stroke-width="1.5"/>'
            y += 28
    t, y = lines(20, y + 30, ['To look further, widen the dates: every scene', 'over the area is listed, and each is read the', 'same way. Choose a clear one first.'], 16, fill=MUTED)
    body += t
    return svg(y + 10, 'From a question to the cells',
               'Four boxes joined by arrows. Find satellite products: a question becomes a product, Sentinel-2 L2A on Earth '
               'Search, no account needed. Search a satellite catalog: the study area and a date give one scene, its files '
               'listed, nothing downloaded. Raster input: only the window over Manila is read from band 11, about 5.6 MB of a '
               '54.9 MB file. Clip raster and Sample a raster: the water cells, and the water within 500 m of each hospital. '
               'To look further, widen the dates; choose a clear scene first.', body)


def band_11_medians():
    """The medians of the window's cells below and above the ninth workflow's level, from the window kept under
    ~/Downloads/Fieldwork (not in this repository: the Copernicus data are read from Earth Search, not redistributed)."""
    import json
    import numpy
    held = Path.home() / 'Downloads' / 'Fieldwork' / 'sentinel2-manila-b11'
    meta = json.loads((held / 'window.json').read_text())
    v = numpy.fromfile(held / 'window.f32', dtype='<f4')
    v = v[numpy.isfinite(v)]
    return float(numpy.median(v[v < WATER_LEVEL])), float(numpy.median(v[v >= WATER_LEVEL]))


WATER_LEVEL = -0.05
WATER_MEDIAN, LAND_MEDIAN = -0.0912, 0.0808  # replaced by main() from the window, where it is kept


def main():
    global WATER_MEDIAN, LAND_MEDIAN
    try:
        WATER_MEDIAN, LAND_MEDIAN = band_11_medians()
        print(f'band 11 medians: water {WATER_MEDIAN:.4f}, land {LAND_MEDIAN:.4f}')
    except FileNotFoundError:
        print('band 11 window not kept here: drawing the medians as recorded')
    ground = ground_under_hospitals()
    for name, drawn in [('story-nine-questions.svg', nine_questions()),
                        ('story-what-sentinel-2-sees.svg', what_sentinel_2_sees()),
                        ('story-finding-the-files.svg', finding_the_files()),
                        ('story-heights-on-a-coast.svg', heights_on_a_coast()), ('story-one-ruler.svg', one_ruler()),
                        ('story-near-the-line.svg', near_the_line(ground)),
                        ('story-how-the-level-is-built.svg', how_the_level_is_built()),
                        ('story-what-this-does-not-say.svg', what_this_does_not_say())]:
        (DOCS / name).write_text(drawn, encoding='utf-8')
        print('wrote', DOCS / name)


if __name__ == '__main__':
    main()
