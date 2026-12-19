# The big example's moving graphics (BX-18b), drawn with Manim (MIT): the title, the whole loop as one drawing, and
# the end card. Each is a short silent WebM a row plays like any other clip.
#   python3 scripts/bigexample/scenes.py <folder>      (needs manim, and its Cairo and Pango; ffmpeg)
import sys, os, subprocess, tempfile
from manim import *

FONT = 'DejaVu Sans'                 # on every Ubuntu machine: Pango falls back to a serif without a name
NIGHT, SEA, SKY, PAPER = '#10263d', '#2f7fb8', '#8fd3ea', '#f3f7fb'
config.pixel_width, config.pixel_height, config.frame_rate = 1280, 720, 30
config.background_color = NIGHT

def drop(size=0.3, colour=SKY):
    """A raindrop: a ball with a point on top."""
    ball = Circle(radius=size, color=colour, fill_opacity=1, stroke_width=0)
    tip = Polygon([-size * 0.86, size * 0.5, 0], [size * 0.86, size * 0.5, 0], [0, size * 1.9, 0], color=colour, fill_opacity=1, stroke_width=0)
    return VGroup(ball, tip)

class Title(Scene):                  # 4 s: the drop falls, the name writes itself, a wave draws under it
    def construct(self):
        name = Text('Where Does the Rain Go?', font=FONT, font_size=60, weight=BOLD, color=PAPER)
        small = Text('The water cycle', font=FONT, font_size=30, color=SKY).next_to(name, DOWN, buff=0.75)
        wave = FunctionGraph(lambda x: 0.09 * np.sin(3 * x), x_range=[-4.4, 4.4], color=SEA, stroke_width=6).next_to(name, DOWN, buff=0.3)
        d = drop().move_to(UP * 2.9)
        self.add(wave, d)                # something drawn from the first frame: a row's tile shows it
        self.play(d.animate.move_to(UP * 1.5), run_time=0.7, rate_func=rate_functions.ease_in_quad)
        self.play(Write(name), run_time=1.3)
        self.play(FadeIn(small, shift=UP * 0.2), run_time=0.9)
        self.wait(1.1)

class Loop(Scene):                   # 6.5 s: the four steps round a ring, a drop travelling it once
    def construct(self):
        ring = Circle(radius=2.35, color=SEA, stroke_width=5)
        steps = [('Evaporation', UP + LEFT), ('Condensation', UP + RIGHT), ('Precipitation', DOWN + RIGHT), ('Collection', DOWN + LEFT)]
        where = [ring.point_at_angle(a) for a in (PI * 0.75, PI * 0.25, -PI * 0.25, -PI * 0.75)]
        dots = VGroup(*[Dot(p, radius=0.13, color=PAPER) for p in where])
        words = VGroup(*[Text(n, font=FONT, font_size=30, color=PAPER).next_to(p, side, buff=0.25) for (n, side), p in zip(steps, where)])
        arrows = VGroup(*[Arc(radius=2.35, start_angle=a - 0.25, angle=-PI / 2 + 0.5, color=SKY, stroke_width=7).add_tip(tip_length=0.22)
                          for a in (PI * 0.75, PI * 0.25, -PI * 0.25, -PI * 0.75)])
        sun = Circle(radius=0.5, color='#f6c343', fill_opacity=1, stroke_width=0)
        rays = VGroup(*[Line(ORIGIN, RIGHT * 0.28, color='#f6c343', stroke_width=5).shift(RIGHT * 0.68).rotate(i * TAU / 10, about_point=ORIGIN) for i in range(10)])
        self.add(ring, sun)
        self.play(FadeIn(dots), Create(rays), run_time=1.3)
        d = drop(0.16).move_to(where[3])
        self.add(d)
        for i in range(4):               # sea to sky, sky to cloud, cloud to rain, rain to sea
            turn = Arc(radius=2.35, start_angle=(PI * 1.25, PI * 0.75, PI * 0.25, -PI * 0.25)[i], angle=-PI / 2)
            self.play(MoveAlongPath(d, turn), Create(arrows[(i + 3) % 4]), FadeIn(words[(i + 3) % 4]), run_time=1.05)
        self.play(Rotate(rays, PI / 5), Indicate(sun, color='#f6c343', scale_factor=1.15), run_time=1.0)

class EndCard(Scene):                # 7 s: the question, then a glass filling
    def construct(self):
        ask = Text('Where has your glass\nof water been?', font=FONT, font_size=54, weight=BOLD, color=PAPER, line_spacing=1.1).shift(LEFT * 2.1)
        glass = Polygon([-0.9, 1.3, 0], [-0.65, -1.3, 0], [0.65, -1.3, 0], [0.9, 1.3, 0], color=PAPER, stroke_width=6).shift(RIGHT * 4.2)
        water = Polygon([-0.8, 0.55, 0], [-0.65, -1.26, 0], [0.65, -1.26, 0], [0.8, 0.55, 0], color=SEA, fill_opacity=0.9, stroke_width=0).shift(RIGHT * 4.2)
        d = drop(0.2).move_to(RIGHT * 4.2 + UP * 4.3)
        self.add(glass)
        self.wait(0.8)
        self.play(d.animate.move_to(RIGHT * 4.2 + DOWN * 0.9), run_time=0.7, rate_func=rate_functions.ease_in_quad)
        self.play(FadeOut(d, run_time=0.2), GrowFromEdge(water, DOWN, run_time=1.5), Write(ask, run_time=2.0))
        self.wait(3.5)

if __name__ == '__main__':
    out = os.path.join(sys.argv[1], 'assets')
    os.makedirs(out, exist_ok=True)
    for scene, name in [(Title, 'title.webm'), (Loop, 'water-loop.webm'), (EndCard, 'end-card.webm')]:
        with tempfile.TemporaryDirectory() as scratch, tempconfig({'media_dir': scratch, 'output_file': 'scene', 'verbosity': 'ERROR', 'progress_bar': 'none'}):
            s = scene()
            s.render()
            # One key frame a second (BX-11), like the footage; VP9, which the test browser plays too.
            subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(s.renderer.file_writer.movie_file_path), '-an',
                            '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
                            '-g', '30', '-keyint_min', '30', os.path.join(out, name)], check=True)
