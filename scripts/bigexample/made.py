# The big example's made-up documents (BX-1): a handout (PDF), field notes (Word) and slides (PowerPoint), and the
# made-up experts' cards (PNG) for "Ask an expert": full frame, and the name tag that sits in a corner.
#   python3 scripts/bigexample/made.py <folder>      (needs reportlab, python-docx, python-pptx and Pillow)
import sys, os
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from docx import Document
from pptx import Presentation
from pptx.util import Inches, Pt
from PIL import Image, ImageDraw, ImageFont

out = os.path.join(sys.argv[1], 'assets')
os.makedirs(out, exist_ok=True)
steps = [('Evaporation', 'The sun warms water, which rises as vapour.'), ('Condensation', 'Vapour cools into droplets: clouds.'),
         ('Precipitation', 'Heavy droplets fall as rain or snow.'), ('Collection', 'Water gathers in seas, rivers, ice and underground.')]

c = canvas.Canvas(os.path.join(out, 'handout.pdf'), pagesize=A4, invariant=1)
c.setFont('Helvetica-Bold', 22); c.drawString(72, 760, 'The Water Cycle: student handout')
c.setFont('Helvetica', 13)
for i, (name, line) in enumerate(steps):
    c.drawString(72, 710 - i * 40, f'{i + 1}. {name}: {line}')
c.drawString(72, 520, 'Draw the four steps as a circle, with arrows.')
c.showPage(); c.save()

d = Document()
d.add_heading('Field notes: Columbia Glacier', 1)
d.add_paragraph('Landsat images from 1986 to 2011 show the glacier retreating about 20 km.')
d.add_paragraph('For row 19: crop the frame so the labels stay out.')
d.core_properties.created = d.core_properties.modified = __import__('datetime').datetime(2026, 12, 1)
d.save(os.path.join(out, 'field-notes.docx'))

p = Presentation()
for name, line in [('The Water Cycle', 'Episode 07')] + steps:
    s = p.slides.add_slide(p.slide_layouts[1])
    s.shapes.title.text = name
    s.placeholders[1].text = line
p.save(os.path.join(out, 'lesson-slides.pptx'))

# The experts are made up: no photos, a drawn head and shoulders. Pillow's own font, so every machine draws the same.
font = lambda size: ImageFont.load_default(size=size)
def person(draw, x, y, r, colour):
    draw.ellipse((x - r, y - r, x + r, y + r), fill=colour)
    draw.chord((x - 2.1 * r, y + 1.2 * r, x + 2.1 * r, y + 5 * r), 180, 360, fill=colour)

for key, first, last, job, colour in [('rhea', 'Rhea', 'Vance', 'Hydrologist', '#6a3fb5'), ('owen', 'Owen', 'Tate', 'Soil scientist', '#1b6b3e')]:
    card = Image.new('RGB', (1280, 720), '#e9eef6')
    d = ImageDraw.Draw(card)
    d.ellipse((440, 110, 840, 510), fill='#d6e2fb')
    person(d, 640, 312, 80, colour)
    d.rectangle((0, 560, 1280, 650), fill='#141414')
    d.text((80, 605), f'Dr {first} {last}', font=font(44), fill='#ffffff', anchor='lm')
    d.text((80 + d.textlength(f'Dr {first} {last}', font=font(44)) + 40, 605), job, font=font(36), fill='#c9d5f2', anchor='lm')
    card.save(os.path.join(out, f'{key}-card.png'), optimize=True)
    tag = Image.new('RGB', (480, 270), '#ffffff')
    d = ImageDraw.Draw(tag)
    d.rectangle((0, 0, 479, 269), outline='#c9c9c9', width=4)
    person(d, 110, 105, 40, colour)
    d.text((200, 110), f'Dr {first}', font=font(38), fill='#141414', anchor='lm')
    d.text((200, 155), last, font=font(38), fill='#141414', anchor='lm')
    d.text((200, 205), job, font=font(28), fill='#5f5f5f', anchor='lm')
    tag.save(os.path.join(out, f'{key}-name-tag.png'), optimize=True)

# For Review and Settings (BX-18c), beside assets/ in review/ (build.test.ts reads them; no row names them): a small
# drawn picture for each made-up person, and two frames of the video with a reviewer's drawing on them, named as the
# app names a frame it hands to a drawing plugin ("frame 2.4 s into row 11.png").
import subprocess
review = os.path.join(sys.argv[1], 'review')
os.makedirs(review, exist_ok=True)
PEOPLE = {'Kiva': '#2a5bd7', 'Sam': '#b45309', 'Ana': '#0f766e', 'Leo': '#9d174d', 'Maya': '#6d28d9', 'Jordan': '#4d7c0f',
          'Rhea Vance': '#6a3fb5', 'Owen Tate': '#1b6b3e'}
for name, colour in PEOPLE.items():
    face = Image.new('RGB', (96, 96), '#e9eef6')
    d = ImageDraw.Draw(face)
    person(d, 48, 34, 16, colour)
    d.text((48, 84), name[0], font=font(18), fill='#ffffff', anchor='mm')
    face.save(os.path.join(review, f'{name}.png'), optimize=True)

def frame(clip, at, name, mark):
    """One frame of a clip, 1280 wide, with a red ring and a word drawn on it as a reviewer would in a drawing plugin."""
    to = os.path.join(review, name)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(at), '-i', os.path.join(out, clip), '-frames:v', '1',
                    '-vf', 'scale=1280:720', to], check=True)
    shot = Image.open(to).convert('RGB')
    d = ImageDraw.Draw(shot)
    x, y, r, word = mark
    d.ellipse((x - r, y - r, x + r, y + r), outline='#e03131', width=8)
    d.line((x + r + 150, y - r - 60, x + r * 0.75, y - r * 0.75), fill='#e03131', width=8)
    d.text((x + r + 160, y - r - 70), word, font=font(40), fill='#e03131', anchor='lm')
    shot.save(to, optimize=True)

frame('harvey-swirl.webm', 2.4, 'frame 2.4 s into row 11.png', (640, 360, 120, 'the eye'))
frame('columbia-glacier.mp4', 6, 'frame 3 s into row 24.png', (700, 300, 90, 'the ice front'))
