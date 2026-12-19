# The big example's two 3D captures (BX-18b), made in code so the example needs nobody's scan: Gaussian splats (.ply)
# the app flies round. A globe wrapped in NASA's "Cloudy Earth" map, and a water molecule that lies on its side in
# its file, so its row turns it over.
#   python3 scripts/bigexample/splats.py <folder>      (needs numpy and Pillow; assets/cloudy-earth.jpg from media.ts)
import sys, os
import numpy as np
from PIL import Image

out = os.path.join(sys.argv[1], 'assets')
PROPS = ['x', 'y', 'z', 'f_dc_0', 'f_dc_1', 'f_dc_2', 'opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3']

def on_ball(n):
    """n points spread evenly over a ball's surface (a Fibonacci spiral): no seed, the same on every machine."""
    i = np.arange(n) + 0.5
    y = 1 - 2 * i / n
    turn = np.pi * (3 - np.sqrt(5)) * i
    r = np.sqrt(1 - y * y)
    return np.stack([r * np.cos(turn), y, r * np.sin(turn)], axis=1)

def save(name, points, colours, size):
    """A splat the way 3D Gaussian splatting writes it: the colour as its first harmonic, the size as a logarithm."""
    n = len(points)
    rows = np.zeros((n, len(PROPS)), dtype='<f4')
    rows[:, 0:3] = points               # the app shows a file as written: y up, z towards the camera
    rows[:, 3:6] = (colours - 0.5) / 0.28209479177387814
    rows[:, 6] = 6                      # solid
    rows[:, 7:10] = np.log(size)
    rows[:, 10] = 1                     # not turned
    head = f'ply\nformat binary_little_endian 1.0\nelement vertex {n}\n' + ''.join(f'property float {p}\n' for p in PROPS) + 'end_header\n'
    with open(os.path.join(out, name), 'wb') as f:
        f.write(head.encode() + rows.tobytes())

# The globe: each point takes the map's colour at its latitude and longitude. The map is a Mollweide ellipse, so the
# latitude is solved for the ellipse's own angle (Newton, a few steps), then the longitude squeezed by it.
world = np.asarray(Image.open(os.path.join(out, 'cloudy-earth.jpg')).convert('RGB'), dtype=np.float32) / 255
h, w = world.shape[:2]
p = on_ball(60000)
lat = np.arcsin(np.clip(p[:, 1], -0.999, 0.999))
lon = np.arctan2(p[:, 0], p[:, 2])       # Africa faces the front
t = lat.copy()
for _ in range(12):
    t -= (2 * t + np.sin(2 * t) - np.pi * np.sin(lat)) / (2 + 2 * np.cos(2 * t))
px = np.clip((0.5 + 0.497 * (lon / np.pi) * np.cos(t)) * w, 0, w - 1).astype(int)
py = np.clip((0.5 - 0.497 * np.sin(t)) * h, 0, h - 1).astype(int)
save('cloudy-earth.ply', p, world[py, px], 0.009)

# The molecule: oxygen with a hydrogen each side, 104.5° apart, each ball lit a little from above so it reads as
# round. Written with its "up" along the file's z, the way many captures arrive: the row's edit turns it over.
half = np.radians(104.5 / 2)
balls = [((0, 0, 0), 0.62, (0.86, 0.16, 0.14))] + [((s * np.sin(half), -np.cos(half), 0), 0.42, (0.94, 0.95, 0.97)) for s in (-1, 1)]
points, colours = [], []
for centre, radius, colour in balls:
    b = on_ball(int(9000 * radius * radius / 0.38))
    points.append(b * radius + np.array(centre))
    colours.append(np.array(colour) * (0.62 + 0.38 * (b[:, 1:2] * 0.8 + b[:, 2:3] * 0.6).clip(-1, 1) * 0.5 + 0.19))
points = np.concatenate(points)
points = np.stack([points[:, 0], -points[:, 2], points[:, 1]], axis=1)     # on its side: up is z
save('water-molecule.ply', points, np.concatenate(colours).clip(0, 1), 0.012)
