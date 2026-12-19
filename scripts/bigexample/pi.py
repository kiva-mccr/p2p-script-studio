# The π lesson's pictures (BX-21), all made here: six chalkboard animations drawn with Manim (MIT), two of them
# loops that end where they start, and two pencil sketches drawn with Pillow. Nothing is downloaded.
#   python3 scripts/bigexample/pi.py <folder>      (needs manim with its Cairo and Pango, Pillow and ffmpeg)
import sys, os, math, random, subprocess, tempfile
from manim import *
from PIL import Image, ImageDraw, ImageFont

FONT = 'DejaVu Sans'                 # named, or Pango draws a serif (scenes.py)
BOARD, CHALK, YELLOW_, BLUE_, RED_ = '#17352b', '#f4f1e8', '#f6c343', '#8fd3ea', '#ef8a7a'
config.pixel_width, config.pixel_height, config.frame_rate = 1280, 720, 30
config.background_color = BOARD
DIGITS = '3.14159265358979323846264338327950288419716939937510582097494459230781640628620899'

def ruler(left, unit, upto, y):
    """A number line from 0 to `upto`, one tick a unit."""
    line = Line([left - 0.3, y, 0], [left + upto * unit + 0.3, y, 0], color=CHALK, stroke_width=4)
    ticks = VGroup(*[Line([left + n * unit, y - 0.14, 0], [left + n * unit, y + 0.14, 0], color=CHALK, stroke_width=4) for n in range(upto + 1)])
    names = VGroup(*[Text(str(n), font=FONT, font_size=30, color=CHALK).move_to([left + n * unit, y - 0.5, 0]) for n in range(upto + 1)])
    return VGroup(line, ticks, names)

def wheel(t, left, y, across, colour=CHALK):
    """A wheel `across` wide that has rolled `t` of a turn (0 to 1) from `left`, with a mark that started on the ground."""
    r, turn = across / 2, t * TAU
    centre = np.array([left + t * PI * across, y + r, 0])
    at = -PI / 2 - turn
    rim = centre + r * np.array([math.cos(at), math.sin(at), 0])
    return VGroup(Circle(radius=r, color=colour, stroke_width=5).move_to(centre), Line(centre, rim, color=colour, stroke_width=3),
                  Dot(rim, radius=0.09, color=RED_), Dot(centre, radius=0.05, color=colour))

def trail(t, left, y, across):
    return Line([left, y, 0], [left + max(t, 0.001) * PI * across, y, 0], color=YELLOW_, stroke_width=10)

class Title(Scene):                  # 4 s: the circle and its width draw themselves, then the question
    def construct(self):
        ring = Circle(radius=1.25, color=CHALK, stroke_width=6).shift(UP * 1.35)
        across = Line(ring.get_left(), ring.get_right(), color=YELLOW_, stroke_width=6)
        name = Text('Why Does π Turn Up in Every Circle?', font=FONT, font_size=46, weight=BOLD, color=CHALK).shift(DOWN * 1.2)
        small = Text('Round, across, and one odd number', font=FONT, font_size=28, color=BLUE_).next_to(name, DOWN, buff=0.45)
        self.add(Dot(ring.get_center(), radius=0.06, color=CHALK), ring.copy().set_stroke(opacity=0.2))
        self.play(Create(ring), run_time=1.1)
        self.play(Create(across), Write(name), run_time=1.3)
        self.play(FadeIn(small, shift=UP * 0.2), run_time=0.7)
        self.wait(0.9)

class Digits(Scene):                 # 6 s, a loop: two rows of digits slide one whole strip, opposite ways
    def construct(self):
        big = Text('π', font=FONT, font_size=260, color=CHALK).set_opacity(0.16)
        self.add(big)
        moves = []
        for y, way, size, colour in [(1.9, -1, 52, CHALK), (-1.9, 1, 40, BLUE_)]:
            strip = Text(DIGITS, font=FONT, font_size=size, color=colour)
            wide = strip.width + 0.5
            pair = VGroup(strip, strip.copy().shift(RIGHT * wide)).move_to([wide / 2 if way < 0 else -wide / 2, y, 0])
            # The copy ends where the first began: the last frame is the first again.
            self.add(pair)
            moves.append(pair.animate(rate_func=linear).shift(RIGHT * wide * way))
        self.play(*moves, run_time=6)

class Unroll(Scene):                 # 6 s: a wheel one unit across rolls one turn along a ruler and stops past 3
    def construct(self):
        left, unit, y = -5.3, 2.65, -1.6
        t = ValueTracker(0)
        self.add(ruler(left, unit, 4, y), always_redraw(lambda: trail(t.get_value(), left, y, unit)), always_redraw(lambda: wheel(t.get_value(), left, y, unit)))
        self.wait(0.5)
        self.play(t.animate.set_value(1), run_time=3.6, rate_func=smooth)
        stop = left + PI * unit
        mark = VGroup(Line([stop, y + 0.2, 0], [stop, y - 0.95, 0], color=RED_, stroke_width=4),
                      Text('3.14…', font=FONT, font_size=40, weight=BOLD, color=YELLOW_).move_to([stop, y - 1.3, 0]))
        self.play(FadeIn(mark, shift=UP * 0.15), run_time=0.7)
        self.wait(1.2)

class ThreeAndABit(Scene):           # 5 s: three bars as long as the wheel is wide fit along the trail, with a bit left
    def construct(self):
        left, unit, y = -5.3, 2.65, -1.0
        self.add(ruler(left, unit, 4, y), trail(1, left, y, unit), wheel(0, left, y, unit).set_stroke(opacity=0.35).set_fill(opacity=0))
        bars = VGroup(*[Line([left + n * unit + 0.05, y + 0.5, 0], [left + (n + 1) * unit - 0.05, y + 0.5, 0], color=BLUE_, stroke_width=16) for n in range(3)])
        counts = VGroup(*[Text(str(n + 1), font=FONT, font_size=34, color=BLUE_).next_to(bars[n], UP, buff=0.2) for n in range(3)])
        bit = Line([left + 3 * unit + 0.05, y + 0.5, 0], [left + PI * unit, y + 0.5, 0], color=RED_, stroke_width=16)
        word = Text('and a bit', font=FONT, font_size=30, color=RED_).next_to(bit, UP, buff=0.25).shift(RIGHT * 0.5)
        self.wait(0.4)
        for n in range(3):
            self.play(FadeIn(bars[n], shift=DOWN * 0.6), FadeIn(counts[n]), run_time=0.8)
        self.play(FadeIn(bit, shift=DOWN * 0.6), FadeIn(word), run_time=0.9)
        self.wait(1.3)

class Sizes(Scene):                  # 6 s, a loop: three sizes of wheel roll one turn out and one turn back
    def construct(self):
        t = ValueTracker(0)
        left = -5.6
        for across, y, name in [(0.75, 2.0, 'a coin'), (1.3, 0.1, 'a bike wheel'), (2.0, -2.9, "the Earth's equator")]:
            self.add(Line([left - 0.3, y, 0], [6.6, y, 0], color=CHALK, stroke_width=3).set_opacity(0.5),
                     Text(name, font=FONT, font_size=26, color=BLUE_).move_to([4.9, y + 0.45, 0]),
                     always_redraw(lambda a=across, yy=y: trail(t.get_value(), left, yy, a)),
                     always_redraw(lambda a=across, yy=y: VGroup(*[Line([left + n * a, yy - 0.12, 0], [left + n * a, yy + 0.12, 0], color=CHALK, stroke_width=3)
                                                                   for n in range(1, 4) if n * a <= t.get_value() * PI * a + 0.01])),
                     always_redraw(lambda a=across, yy=y: wheel(t.get_value(), left, yy, a)))
        self.play(t.animate.set_value(1), run_time=2.6, rate_func=smooth)
        self.wait(0.8)
        self.play(t.animate.set_value(0), run_time=2.6, rate_func=smooth)

class Wedges(Scene):                 # 7 s: twelve wedges of a circle laid tip up, tip down: half the way round by one radius
    def construct(self):
        n, r = 12, 1.9
        angle = TAU / n
        slices = VGroup(*[AnnularSector(inner_radius=0, outer_radius=r, angle=angle, start_angle=i * angle,
                                        color=(BLUE_ if i % 2 == 0 else YELLOW_), fill_opacity=0.85, stroke_color=BOARD, stroke_width=2) for i in range(n)])
        slices.shift(UP * 0.9)
        self.add(slices)
        self.wait(0.9)
        step = r * angle                 # one wedge's curved edge
        start_x, mid_y = -(n / 2) * step / 2, -1.2
        moves = []
        for i, s in enumerate(slices):
            up = i % 2 == 0
            to = s.copy().shift(DOWN * 0.9).rotate((PI / 2 if up else -PI / 2) - (i * angle + angle / 2), about_point=ORIGIN)
            # Tips up sit on the bottom edge; tips down hang from the top edge, half a step along.
            to.shift([start_x + (i // 2) * step + (0 if up else step / 2) + step / 2, mid_y + (-r / 2 if up else r / 2), 0])
            moves.append(Transform(s, to, path_arc=-PI / 3))
        self.play(*moves, run_time=2.6, rate_func=smooth)
        long = Line([start_x, mid_y - r / 2 - 0.3, 0], [start_x + (n / 2) * step, mid_y - r / 2 - 0.3, 0], color=CHALK, stroke_width=4)
        tall = Line([start_x - 0.3, mid_y - r / 2, 0], [start_x - 0.3, mid_y + r / 2, 0], color=CHALK, stroke_width=4)
        words = VGroup(Text('half the way round', font=FONT, font_size=30, color=CHALK).next_to(long, DOWN, buff=0.2),
                       Text('one radius', font=FONT, font_size=30, color=CHALK).rotate(PI / 2).next_to(tall, LEFT, buff=0.2))
        self.play(Create(long), Create(tall), FadeIn(words), run_time=1.2)
        self.wait(2.3)

def sketches(out):
    """Two pencil drawings on paper: lines that wobble a little, the way a hand's do."""
    rnd = random.Random(21)
    bold = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 34)
    pencil = '#3a3a3a'
    def page():
        im = Image.new('RGB', (1280, 720), '#fbf8f1')
        return im, ImageDraw.Draw(im)
    def line(d, pts, width=4):
        pts = [(x + rnd.uniform(-1.6, 1.6), y + rnd.uniform(-1.6, 1.6)) for x, y in pts]
        d.line(pts, fill=pencil, width=width, joint='curve')
    def ring(d, cx, cy, r, turns=1.0, grow=0.0, width=4):
        steps = int(90 * turns)
        line(d, [(cx + (r + grow * i / steps) * math.cos(TAU * i / 90), cy + (r + grow * i / steps) * math.sin(TAU * i / 90)) for i in range(steps + 2)], width)
    def straight(d, a, b, width=4):
        line(d, [(a[0] + (b[0] - a[0]) * i / 24, a[1] + (b[1] - a[1]) * i / 24) for i in range(25)], width)

    im, d = page()                    # the lid from above, string once round it, its loose end trailing off
    ring(d, 400, 350, 190); ring(d, 400, 350, 172, width=2)
    ring(d, 400, 350, 204, turns=1.03, grow=6, width=6)
    straight(d, (604, 392), (1090, 470), 6)
    d.text((300, 600), 'once round the lid', font=bold, fill=pencil)
    d.text((760, 380), 'then pull it straight', font=bold, fill=pencil)
    im.save(os.path.join(out, 'lid-and-string-sketch.png'))

    im, d = page()                    # a circle with its radius and its diameter marked
    ring(d, 640, 350, 240)
    straight(d, (400, 350), (880, 350)); straight(d, (640, 350), (810, 180))
    d.ellipse((632, 342, 648, 358), fill=pencil)
    d.text((750, 250), 'r', font=bold, fill=pencil)
    d.text((470, 362), 'd = 2r', font=bold, fill=pencil)
    d.text((500, 630), 'round = π × d', font=bold, fill=pencil)
    im.save(os.path.join(out, 'radius-sketch.png'))

if __name__ == '__main__':
    out = os.path.join(sys.argv[1], 'pi', 'assets')
    os.makedirs(out, exist_ok=True)
    sketches(out)
    for scene, name in [(Title, 'pi-title.webm'), (Digits, 'pi-digits.webm'), (Unroll, 'pi-unroll.webm'), (ThreeAndABit, 'pi-three-and-a-bit.webm'),
                        (Sizes, 'pi-sizes.webm'), (Wedges, 'pi-wedges.webm')]:
        with tempfile.TemporaryDirectory() as scratch, tempconfig({'media_dir': scratch, 'output_file': 'scene', 'verbosity': 'ERROR', 'progress_bar': 'none'}):
            s = scene()
            s.render()
            # One key frame a second and VP9, as scenes.py writes the episode's.
            subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(s.renderer.file_writer.movie_file_path), '-an',
                            '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
                            '-g', '30', '-keyint_min', '30', os.path.join(out, name)], check=True)
        print(name)
