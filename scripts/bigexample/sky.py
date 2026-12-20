# One-Minute Sky's pictures (BX-22), all made here: five upright Shorts' worth of animations drawn with Manim (MIT) at
# 720 x 1280, the series' intro and outro, and with Pillow its logo and the first episode's thumbnail. Nothing is
# downloaded. Every scene opens with something already drawn (a tile shows a clip's first frame).
#   python3 scripts/bigexample/sky.py <folder>      (needs manim with its Cairo and Pango, Pillow and ffmpeg)
import sys, os, math, random, subprocess, tempfile
from manim import *
from PIL import Image, ImageDraw, ImageFont

FONT = 'DejaVu Sans'                 # named, or Pango draws a serif (scenes.py)
NIGHT, DAY, DUSK, MARS = '#0f1b33', '#4a9be8', '#e8823a', '#c9a26b'
CHALK, SUN, BLUE_, RED_, GROUND = '#f4f1e8', '#ffd84a', '#6fb7ff', '#ff6b4a', '#0a1222'
config.pixel_width, config.pixel_height, config.frame_rate = 720, 1280, 30
config.frame_height, config.frame_width = 8.0, 4.5
config.background_color = NIGHT
W, H = 4.5, 8.0

def sky(colour):
    return Rectangle(width=W + 0.2, height=H + 0.2, stroke_width=0, fill_color=colour, fill_opacity=1)

def words(text, size=30, colour=CHALK, bold=False, widest=4.0):
    t = Text(text, font=FONT, font_size=size, color=colour, weight=BOLD if bold else NORMAL)
    return t.scale_to_fit_width(widest) if t.width > widest else t

def stars(seed, n=26, low=-1.0):
    rnd = random.Random(seed)
    return VGroup(*[Dot([rnd.uniform(-W / 2, W / 2), rnd.uniform(low, H / 2), 0], radius=rnd.uniform(0.012, 0.035), color=CHALK) for _ in range(n)])

def hill(colour=GROUND, top=-2.9):
    """The ground: the top of a very large circle."""
    return Circle(radius=9, stroke_width=0, fill_color=colour, fill_opacity=1).move_to([0, top - 9, 0])

def moon(p, r, at):
    """The Moon as seen, `p` of the way through its month (0 new, 0.5 full): the lit part over a dark disc."""
    dark = Circle(radius=r, stroke_color='#56617a', stroke_width=2, fill_color='#1c2740', fill_opacity=1)
    q = p % 1
    side, c = (1, math.cos(TAU * q)) if q <= 0.5 else (-1, math.cos(TAU * (1 - q)))
    ts = np.linspace(-PI / 2, PI / 2, 40)
    pts = [[side * r * math.cos(t), r * math.sin(t), 0] for t in ts] + [[side * c * r * math.cos(t), r * math.sin(t), 0] for t in ts[::-1]]
    lit = Polygon(*pts, stroke_width=0, fill_color=CHALK, fill_opacity=1)
    return VGroup(dark, lit).move_to(at)

# The series: its two-second title and its end card.

class Intro(Scene):                  # 2 s: the series' name, and a sun coming up over the hill under it
    def construct(self):
        sun = Circle(radius=0.55, stroke_width=0, fill_color=SUN, fill_opacity=1).move_to([0, -3.3, 0])
        name = VGroup(words('ONE-MINUTE', 44, CHALK, True), words('SKY', 96, SUN, True)).arrange(DOWN, buff=0.2).shift(UP * 1.2)
        self.add(stars(1), sun, hill(), name)
        self.play(sun.animate.shift(UP * 1.1), run_time=1.2)
        self.wait(0.8)

class Outro(Scene):                  # 3 s: the name again, and when the next one comes
    def construct(self):
        sun = Circle(radius=0.55, stroke_width=0, fill_color=SUN, fill_opacity=1).move_to([0, -2.2, 0])
        name = VGroup(words('ONE-MINUTE', 36, CHALK, True), words('SKY', 80, SUN, True)).arrange(DOWN, buff=0.18).shift(UP * 1.6)
        more = words('One question, every Friday', 26, BLUE_).shift(DOWN * 0.3)
        self.add(stars(2), sun, hill(), name)
        self.play(sun.animate.shift(DOWN * 1.1), FadeIn(more), run_time=1.6)
        self.wait(1.4)

# 1. Why is the sky blue?

class BlueHook(Scene):               # 4 s, a loop: a noon sky, the Sun's rays turning one step round
    def construct(self):
        at = [0.9, 2.2, 0]
        rays = VGroup(*[Line(ORIGIN, RIGHT * 0.45, color=SUN, stroke_width=7).shift(RIGHT * 0.95).rotate(i * TAU / 12, about_point=ORIGIN) for i in range(12)]).shift(at)
        self.add(sky(DAY), rays, Circle(radius=0.7, stroke_width=0, fill_color=SUN, fill_opacity=1).move_to(at), hill('#2f6b3a'))
        self.play(Rotate(rays, TAU / 12, about_point=at), run_time=4, rate_func=linear)

class WhiteLight(Scene):             # 5 s: one white beam comes down and opens into its colours
    def construct(self):
        beam = Rectangle(width=0.5, height=3.2, stroke_width=0, fill_color=WHITE, fill_opacity=1).move_to([0, 2.4, 0])
        colours = ['#ff4b3e', '#ff9a2e', '#ffe14a', '#58d26a', '#4aa3ff', '#8b6cff']
        fan = VGroup(*[Polygon([-0.25 + i * 0.5 / 6, 0.8, 0], [-0.25 + (i + 1) * 0.5 / 6, 0.8, 0], [-1.8 + (i + 1) * 0.6, -3.2, 0], [-1.8 + i * 0.6, -3.2, 0],
                               stroke_width=0, fill_color=c, fill_opacity=1) for i, c in enumerate(colours)])
        self.add(beam, words('sunlight', 28).next_to(beam, RIGHT, buff=0.3))
        self.wait(0.8)
        self.play(LaggedStart(*[FadeIn(f, shift=DOWN * 0.5) for f in fan], lag_ratio=0.15), run_time=2.2)
        self.play(FadeIn(words('every colour at once', 28).move_to([0, -3.6, 0])), run_time=0.6)
        self.wait(1.4)

class Scatter(Scene):                # 6 s: red goes straight through the air, blue is knocked from one molecule to the next
    def construct(self):
        rnd = random.Random(7)
        air = VGroup(*[Dot([rnd.uniform(-2, 2), rnd.uniform(-2.6, 2.2), 0], radius=0.05, color=CHALK).set_opacity(0.45) for _ in range(46)])
        hits = [[-0.6, 3.9, 0], [-0.6, 1.6, 0], [0.9, 0.7, 0], [-0.2, -0.4, 0], [1.5, -1.3, 0], [0.4, -2.2, 0], [2.4, -3.0, 0]]
        blue = VMobject(color=BLUE_, stroke_width=7).set_points_as_corners(hits)
        red = Line([-1.4, 3.9, 0], [-1.4, -3.9, 0], color=RED_, stroke_width=7)
        self.add(air, VGroup(*[Dot(h, radius=0.09, color=CHALK) for h in hits[1:-1]]), words('air', 26, CHALK).move_to([1.7, 2.9, 0]))
        self.wait(0.5)
        self.play(Create(red), run_time=1.2, rate_func=linear)
        self.play(Create(blue), run_time=2.6, rate_func=linear)
        self.play(FadeIn(words('red: straight on', 24, RED_, widest=1.9).move_to([-0.3, -3.5, 0])), FadeIn(words('blue: scattered', 24, BLUE_, widest=1.9).move_to([1.0, 3.5, 0])), run_time=0.5)
        self.wait(1.2)

class Everywhere(Scene):             # 5 s: someone on the ground, blue arriving from all over the sky
    def construct(self):
        you = [0, -2.5, 0]
        body = VGroup(Circle(radius=0.14, color=CHALK, stroke_width=5).move_to([0, -2.35, 0]), Line([0, -2.5, 0], [0, -2.9, 0], color=CHALK, stroke_width=5))
        sun = Circle(radius=0.45, stroke_width=0, fill_color=SUN, fill_opacity=1).move_to([1.4, 3.0, 0])
        self.add(sky('#16305c'), sun, hill(), body)
        arrows = VGroup(*[Arrow([2.6 * math.cos(a), -2.4 + 5.2 * math.sin(a), 0], [0.5 * math.cos(a), -2.35 + 0.5 * math.sin(a), 0], color=BLUE_, stroke_width=6, buff=0,
                                max_tip_length_to_length_ratio=0.12) for a in np.linspace(0.25, PI - 0.25, 7)])
        self.wait(0.4)
        self.play(LaggedStart(*[GrowArrow(a) for a in arrows], lag_ratio=0.2), run_time=2.6)
        self.play(FadeIn(words('blue from every direction', 26, BLUE_).move_to([0, -3.6, 0])), run_time=0.5)
        self.wait(1.5)

# 2. Why does the Moon change shape?

class MoonHook(Scene):               # 4 s, a loop: one month of the Moon
    def construct(self):
        p = ValueTracker(0.5)                     # from full to full: a new Moon as the first frame looked like an empty tile
        self.add(stars(3, low=-3.9), always_redraw(lambda: moon(p.get_value(), 1.5, [0, 0.4, 0])))
        self.play(p.animate.set_value(1.5), run_time=4, rate_func=linear)

class HalfLit(Scene):                # 5 s: sunlight from the left, half the Moon lit, half not
    def construct(self):
        r, at = 1.2, np.array([0.7, 0, 0])
        dark = Circle(radius=r, stroke_color='#56617a', stroke_width=2, fill_color='#1c2740', fill_opacity=1).move_to(at)
        lit = AnnularSector(inner_radius=0, outer_radius=r, angle=PI, start_angle=PI / 2, stroke_width=0, fill_color=CHALK, fill_opacity=1).move_arc_center_to(at)
        rays = VGroup(*[Arrow([-2.2, y, 0], [-1.0, y, 0], color=SUN, stroke_width=6, buff=0) for y in (-0.9, -0.3, 0.3, 0.9)])
        self.add(stars(4), dark, words('the Sun is this way', 24, SUN).move_to([-0.6, 3.2, 0]), Arrow([-0.4, 2.8, 0], [-1.9, 2.8, 0], color=SUN, stroke_width=5, buff=0))
        self.wait(0.5)
        self.play(LaggedStart(*[GrowArrow(a) for a in rays], lag_ratio=0.15), FadeIn(lit), run_time=1.6)
        self.play(FadeIn(words('day side', 22, widest=1.0).move_to([0.05, -1.6, 0])), FadeIn(words('night side', 22, '#8fa0c4', widest=1.1).move_to([1.4, -1.6, 0])), run_time=0.6)
        self.wait(2.3)

class Orbit(Scene):                  # 7 s: the Moon goes once round the Earth, seen from above, with what we see of it below
    def construct(self):
        centre, far = np.array([0, 1.5, 0]), 1.55
        a = ValueTracker(0)                       # 0 to 1: once round, starting between us and the Sun
        def where():
            ang = PI / 2 + TAU * a.get_value()
            return centre + far * np.array([math.cos(ang), math.sin(ang), 0])
        def small():
            at = where()
            return VGroup(Circle(radius=0.22, stroke_width=0, fill_color='#1c2740', fill_opacity=1).move_to(at),
                          AnnularSector(inner_radius=0, outer_radius=0.22, angle=PI, start_angle=0, stroke_width=0, fill_color=CHALK, fill_opacity=1).move_arc_center_to(at))
        sunlight = VGroup(*[Arrow([x, 3.9, 0], [x, 3.4, 0], color=SUN, stroke_width=5, buff=0, max_tip_length_to_length_ratio=0.4) for x in (-1.5, -0.5, 0.5, 1.5)])
        self.add(sunlight, Circle(radius=far, color='#56617a', stroke_width=2).move_to(centre), Circle(radius=0.34, stroke_width=0, fill_color=DAY, fill_opacity=1).move_to(centre),
                 words('us', 20, GROUND).move_to(centre), Line([-2.25, -0.8, 0], [2.25, -0.8, 0], color='#56617a', stroke_width=2),
                 words('what we see', 24, '#8fa0c4').move_to([0, -1.2, 0]), always_redraw(small), always_redraw(lambda: moon(a.get_value(), 1.0, [0, -2.6, 0])))
        self.wait(0.5)
        self.play(a.animate.set_value(1), run_time=5.5, rate_func=linear)
        self.wait(1.0)

class Month(Scene):                  # 5 s: eight Moons in a ring and the length of the month
    def construct(self):
        ring = VGroup(*[moon(i / 8, 0.36, [1.5 * math.sin(TAU * i / 8), 0.6 + 1.5 * math.cos(TAU * i / 8), 0]) for i in range(8)])
        days = VGroup(words('29.5', 64, SUN, True), words('days', 28)).arrange(DOWN, buff=0.1).move_to([0, 0.6, 0])
        self.add(stars(5, low=-3.9), ring[0])
        self.play(LaggedStart(*[FadeIn(m) for m in ring[1:]], lag_ratio=0.3), run_time=2.6)
        self.play(FadeIn(days), FadeIn(words('new Moon to new Moon', 26).move_to([0, -2.4, 0])), run_time=0.6)
        self.wait(1.8)

# 3. Why are sunsets red?

class SunsetHook(Scene):             # 5 s: the Sun goes down and the sky goes from blue to orange
    def construct(self):
        t = ValueTracker(0)
        back = always_redraw(lambda: sky(interpolate_color(ManimColor(DAY), ManimColor(DUSK), t.get_value())))
        sun = always_redraw(lambda: Circle(radius=0.6, stroke_width=0, fill_opacity=1,
                                           fill_color=interpolate_color(ManimColor(SUN), ManimColor('#ff5a2a'), t.get_value())).move_to([0.7, 2.4 - 4.7 * t.get_value(), 0]))
        self.add(back, sun, hill())
        self.wait(0.5)
        self.play(t.animate.set_value(1), run_time=3.5, rate_func=smooth)
        self.wait(1.0)

class Path(Scene):                   # 6 s: light from overhead crosses a little air, light from the horizon crosses a lot
    def construct(self):
        R, top = 6.0, -2.4
        centre = [0, top - R, 0]
        air = Circle(radius=R + 1.1, stroke_width=0, fill_color=DAY, fill_opacity=0.45).move_to(centre)
        you = Dot([0, top, 0], radius=0.09, color=CHALK)
        noon_out, noon_in = Line([0, 3.9, 0], [0, top + 1.1, 0], color=CHALK, stroke_width=5), Line([0, top + 1.1, 0], [0, top, 0], color=SUN, stroke_width=11)
        low = Line([-2.25, top, 0], [0, top, 0], color=RED_, stroke_width=11)
        self.add(air, hill(GROUND, top), you, words('air', 24, CHALK).move_to([1.7, top + 0.6, 0]), words('you', 22).move_to([0.35, top - 0.3, 0]))
        self.wait(0.4)
        self.play(Create(noon_out), run_time=0.8, rate_func=linear)
        self.play(Create(noon_in), FadeIn(VGroup(words('noon:', 24, SUN), words('a short way through', 24, SUN, widest=1.9)).arrange(DOWN, buff=0.1, aligned_edge=LEFT).move_to([1.15, 2.9, 0])), run_time=0.9)
        self.wait(0.5)
        self.play(Create(low), run_time=1.4, rate_func=linear)
        self.play(FadeIn(words('sunset: a long way through', 24, RED_, widest=2.0).move_to([-1.15, top + 0.35, 0])), run_time=0.5)
        self.wait(1.5)

class Filter(Scene):                 # 6 s: a white beam crosses the air, loses its blue on the way and arrives red
    def construct(self):
        n, top, bottom = 16, 3.6, -3.2
        step = (top - bottom) / n
        beam = VGroup(*[Rectangle(width=0.5, height=step + 0.02, stroke_width=0, fill_opacity=1,
                                  fill_color=interpolate_color(ManimColor(WHITE), ManimColor('#ff5a2a'), i / (n - 1))).move_to([0, top - step * (i + 0.5), 0]) for i in range(n)])
        lost = VGroup(*[Arrow([side * 0.3, top - step * i, 0], [side * 1.6, top - step * i - 0.5, 0], color=BLUE_, stroke_width=5, buff=0, max_tip_length_to_length_ratio=0.2)
                        for i, side in zip(range(2, n - 2, 2), [1, -1] * 8)])
        self.add(sky('#182a4d'), beam[0], words('sunlight in', 24).move_to([1.3, 3.5, 0]))
        self.wait(0.3)
        self.play(LaggedStart(*[FadeIn(b) for b in beam[1:]], lag_ratio=0.5), LaggedStart(*[GrowArrow(a) for a in lost], lag_ratio=0.5), run_time=3.6, rate_func=linear)
        self.play(FadeIn(words('what reaches you', 24, RED_).move_to([0, -3.65, 0])), run_time=0.5)
        self.wait(1.6)

class Mars(Scene):                   # 5 s: a butterscotch sky with a blue glow round a small Sun, going down
    def construct(self):
        at = np.array([0.5, 0.4, 0])
        glow = VGroup(*[Circle(radius=0.35 + 0.28 * i, stroke_width=0, fill_color='#7fb6ff', fill_opacity=0.16) for i in range(6)], Circle(radius=0.22, stroke_width=0, fill_color=WHITE, fill_opacity=1)).move_to(at)
        self.add(sky(MARS), glow, hill('#5a3a22', -2.6), words('Mars, at sunset', 26, GROUND).move_to([0, 3.4, 0]))
        self.wait(0.6)
        self.play(glow.animate.shift(DOWN * 2.2), run_time=3.2, rate_func=smooth)
        self.wait(1.2)

# 4. Why do stars twinkle?

class TwinkleHook(Scene):            # 4 s, a loop: stars getting brighter and dimmer, each at its own pace
    def construct(self):
        rnd, t = random.Random(11), ValueTracker(0)
        spots = [([rnd.uniform(-2, 2), rnd.uniform(-2.2, 3.7), 0], rnd.choice([1, 2, 3]), rnd.random()) for _ in range(18)]
        def sparkle():
            out = VGroup()
            for at, beats, start in spots:
                k = 0.5 + 0.5 * math.sin(TAU * (beats * t.get_value() + start))
                out.add(Star(n=4, outer_radius=0.07 + 0.09 * k, inner_radius=0.03, stroke_width=0, fill_color=CHALK, fill_opacity=0.45 + 0.55 * k).move_to(at))
            return out
        self.add(always_redraw(sparkle), hill())
        self.play(t.animate.set_value(1), run_time=4, rate_func=linear)

class Pockets(Scene):                # 6 s: one star's light bent a different way by each pocket of air it crosses
    def construct(self):
        t = ValueTracker(0)
        ys = [3.3, 1.6, 0.5, -0.6, -1.7, -2.6]
        blobs = VGroup(*[Ellipse(width=1.7, height=0.75, stroke_color=BLUE_, stroke_width=2, fill_color=BLUE_, fill_opacity=0.18).move_to([x, y, 0])
                         for x, y in [(-0.3, 1.6), (0.4, 0.5), (-0.2, -0.6), (0.3, -1.7)]])
        def ray():
            k = math.sin(TAU * 2 * t.get_value())
            xs = [0, 0.25 * k, -0.45 * k, 0.5 * k, -0.3 * k, 0.6 * k]
            return VMobject(color=CHALK, stroke_width=5).set_points_as_corners([[x, y, 0] for x, y in zip(xs, ys)])
        self.add(Star(n=4, outer_radius=0.25, inner_radius=0.09, stroke_width=0, fill_color=CHALK, fill_opacity=1).move_to([0, 3.4, 0]), blobs, always_redraw(ray), hill(),
                 words('pockets of air', 24, BLUE_, widest=1.6).move_to([-1.3, 2.5, 0]))
        self.play(t.animate.set_value(1), run_time=6, rate_func=linear)

# 5. Does the Moon get bigger at the horizon?

def roofs():
    rnd = random.Random(5)
    out, x = VGroup(), -2.3
    while x < 2.3:
        w, h = rnd.uniform(0.4, 0.8), rnd.uniform(0.5, 1.4)
        out.add(Rectangle(width=w, height=h, stroke_width=0, fill_color=GROUND, fill_opacity=1).move_to([x + w / 2, -3.2 + h / 2, 0]))
        x += w
    return out.add(Rectangle(width=4.7, height=1.0, stroke_width=0, fill_color=GROUND, fill_opacity=1).move_to([0, -3.6, 0]))

class Horizon(Scene):                # 5 s: the Moon climbs from the rooftops, between two lines that never move apart
    def construct(self):
        r = 0.55
        disc = Circle(radius=r, stroke_width=0, fill_color='#f3e3b0', fill_opacity=1).move_to([0, -1.9, 0])
        rails = VGroup(*[DashedLine([x, -2.6, 0], [x, 3.6, 0], color=SUN, stroke_width=3) for x in (-r, r)])
        self.add(stars(8), disc, roofs())
        self.wait(0.6)
        self.play(Create(rails), run_time=0.8)
        self.play(disc.animate.move_to([0, 2.6, 0]).set_fill(CHALK), run_time=2.2, rate_func=smooth)
        self.play(FadeIn(words('same width', 26, SUN).move_to([0, 0.3, 0])), run_time=0.4)
        self.wait(1.0)

class Ponzo(Scene):                  # 5 s: two bars of one length across rails that meet; the far one looks longer
    def construct(self):
        rails = VGroup(Line([-2.0, -3.6, 0], [-0.15, 3.4, 0], color=CHALK, stroke_width=5), Line([2.0, -3.6, 0], [0.15, 3.4, 0], color=CHALK, stroke_width=5))
        ties = VGroup(*[Line([-2.0 + 1.85 * k, -3.6 + 7 * k, 0], [2.0 - 1.85 * k, -3.6 + 7 * k, 0], color='#56617a', stroke_width=3) for k in np.linspace(0.05, 0.95, 10)])
        near, far = Line([-0.6, -2.2, 0], [0.6, -2.2, 0], color=SUN, stroke_width=12), Line([-0.6, 2.0, 0], [0.6, 2.0, 0], color=SUN, stroke_width=12)
        self.add(ties, rails)
        self.wait(0.5)
        self.play(Create(near), Create(far), run_time=1.0)
        self.wait(1.2)
        ends = VGroup(*[DashedLine([x, -2.2, 0], [x, 2.0, 0], color=RED_, stroke_width=3) for x in (-0.6, 0.6)])
        self.play(Create(ends), run_time=1.0)
        self.wait(1.3)

def stills(out):
    """The logo that sits in a corner of every row, and the first episode's thumbnail."""
    bold = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    # Upright like the frame, because a clip on top's box keeps the frame's shape: a square logo got black bars.
    im = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((6, 6, 354, 634), radius=48, fill=NIGHT, outline=CHALK, width=8)
    d.text((180, 130), '1 MIN', font=ImageFont.truetype(bold, 76), fill=CHALK, anchor='mm')
    d.pieslice((70, 220, 290, 440), 180, 360, fill=SUN)              # the Sun, half up
    d.rectangle((40, 330, 320, 346), fill=CHALK)
    d.text((180, 480), 'SKY', font=ImageFont.truetype(bold, 120), fill=SUN, anchor='mm')
    im.save(os.path.join(out, 'sky-logo.png'))

    im = Image.new('RGB', (720, 1280))
    d = ImageDraw.Draw(im)
    for y in range(1280):                                            # deep blue at the top, pale at the horizon
        k = y / 1279
        d.line([(0, y), (720, y)], fill=(int(30 + 120 * k), int(100 + 110 * k), int(215 + 35 * k)))
    d.ellipse((440, 130, 640, 330), fill=SUN)
    d.pieslice((-400, 1080, 1120, 1900), 180, 360, fill='#2f6b3a')
    for n, (line, size, fill) in enumerate([('WHY IS', 110, 'white'), ('THE SKY', 110, 'white'), ('BLUE?', 190, SUN)]):
        d.text((360, 520 + n * 150 + (40 if n == 2 else 0)), line, font=ImageFont.truetype(bold, size), fill=fill, anchor='mm', stroke_width=6, stroke_fill='#143a7a')
    im.save(os.path.join(out, 'blue-thumbnail.png'))

SCENES = [(Intro, 'sky-intro'), (Outro, 'sky-outro'), (BlueHook, 'blue-hook'), (WhiteLight, 'blue-white-light'), (Scatter, 'blue-scatter'), (Everywhere, 'blue-everywhere'),
          (MoonHook, 'moon-hook'), (HalfLit, 'moon-half-lit'), (Orbit, 'moon-orbit'), (Month, 'moon-month'),
          (SunsetHook, 'sunset-hook'), (Path, 'sunset-path'), (Filter, 'sunset-filter'), (Mars, 'sunset-mars'),
          (TwinkleHook, 'twinkle-hook'), (Pockets, 'twinkle-pockets'), (Horizon, 'illusion-horizon'), (Ponzo, 'illusion-rails')]

if __name__ == '__main__':
    out = os.path.join(sys.argv[1], 'sky', 'assets')
    os.makedirs(out, exist_ok=True)
    stills(out)
    only = sys.argv[2:]
    for scene, name in SCENES:
        if only and name not in only:
            continue
        with tempfile.TemporaryDirectory() as scratch, tempconfig({'media_dir': scratch, 'output_file': 'scene', 'verbosity': 'ERROR', 'progress_bar': 'none'}):
            s = scene()
            s.render()
            # One key frame a second and VP9, as scenes.py writes the episode's.
            subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(s.renderer.file_writer.movie_file_path), '-an',
                            '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
                            '-g', '30', '-keyint_min', '30', os.path.join(out, name + '.webm')], check=True)
        print(name)
