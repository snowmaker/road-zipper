"""A second, denser window into the same public-domain 3DEP survey.

The broad city mesh moves Alcatraz nearer the bridge. Sample this inset in
meters along the long axis of the island so the terraces retain their shape.
Run from the workspace root with python3 tools/landscape/island.py.
"""
from base64 import b64encode
import math
import terrain


def height(u, v):
    # Orthogonal basis from the USGS National Map overhead view. The center
    # is the northwestern wing of the cellhouse. Preserve the local vertical,
    # with a slight horizontal compression relative to the source survey.
    east = -13628600.35494 + 968.47957 * (680 + (.796*u - .604*v) / .561) / 1250
    north = 4555396.29255 - 832.11765 * (528 + (.604*u + .796*v) / .561) / 1074
    lat = math.degrees(math.atan(math.sinh(north / 6378137)))
    lon = math.degrees(east / 6378137)
    return terrain.dem(*terrain.plane(lat, lon))


if __name__ == '__main__':
    terrain.data = terrain.read()
    values = bytes(max(0, round(4*height(u, v)))
                   for v in range(-112, 113, 8) for u in range(-264, 265, 8))
    assert len(values) == 67*29
    data = b64encode(values).decode('ascii')
    out = terrain.HERE.parent.parent / 'web/js/bay-isle-height.js'
    out.write_text(
        '// USGS 3DEP, public domain. Rebuild with tools/landscape/island.py.\n'
        '// 67 × 29 samples, spacing 8 m, heights in quarter meters.\n'
        'export const islandHeight = "' + data + '";\n'
    )
