# The big example's made-up documents (BX-1): a handout (PDF), field notes (Word) and slides (PowerPoint).
#   python3 scripts/bigexample/made.py <folder>      (needs reportlab, python-docx and python-pptx)
import sys, os
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from docx import Document
from pptx import Presentation
from pptx.util import Inches, Pt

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
d.add_paragraph('For row 15: crop the frame so the labels stay out.')
d.core_properties.created = d.core_properties.modified = __import__('datetime').datetime(2026, 12, 1)
d.save(os.path.join(out, 'field-notes.docx'))

p = Presentation()
for name, line in [('The Water Cycle', 'Episode 07')] + steps:
    s = p.slides.add_slide(p.slide_layouts[1])
    s.shapes.title.text = name
    s.placeholders[1].text = line
p.save(os.path.join(out, 'lesson-slides.pptx'))
