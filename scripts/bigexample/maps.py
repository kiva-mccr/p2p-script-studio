# The old maps episode's files (BX-23): thirteen scans of twelve world maps, 1325 to 1840, fetched from the Library of
# Congress's image server (each one's record is a source in maps/wiki/sources/, with its rights line), and two
# documents made here: a one-page timeline (PDF) and the notes on the scans (Word).
#   python3 scripts/bigexample/maps.py <folder>      (needs curl, Pillow, reportlab and python-docx)
import sys, os, subprocess, time
from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from docx import Document

IIIF = 'https://tile.loc.gov/image-services/iiif/service:'
WDL = 'gdc:gdcwdl:wd:l_:'
# file: (the scan on the image server, pixels wide, what it is, who made it, when, the Library's item number)
SCANS = {
    'idrisi-world-left.jpg': (WDL + '18:41:8:wdl_18418:T0000014', 1800, "al-Idrisi's round world map, left page", 'al-Idrisi (this copy about 1325)', 1154, '2021667394'),
    'idrisi-world-right.jpg': (WDL + '18:41:8:wdl_18418:T0000015', 1800, "al-Idrisi's round world map, right page", 'al-Idrisi (this copy about 1325)', 1154, '2021667394'),
    'idrisi-miller-1928.jpg': ('gmd:gmd3:g3200:g3200:ct001903', 3000, "al-Idrisi's seventy sheets joined, redrawn in 1928", 'Konrad Miller, after al-Idrisi', 1154, '2007626789'),
    'ptolemy-1478.jpg': (WDL + '10:66:4:wdl_10664:Tolomeo00147', 2400, "Ptolemy's world map, the Rome edition", 'Ptolemy; engraved by Sweynheym and Buckinck', 1478, '2021668470'),
    'waldseemuller-1507-small.jpg': ('gmd:gmd3:g3200:g3200:ct000725C', 1500, 'Universalis cosmographia, the first scan used', 'Martin Waldseemüller', 1507, '2003626426'),
    'waldseemuller-1507.jpg': ('gmd:gmd3:g3200:g3200:ct000725C', 6000, 'Universalis cosmographia, the scan that replaced it', 'Martin Waldseemüller', 1507, '2003626426'),
    'miller-atlas-1519.jpg': (WDL + '18:56:2:wdl_18562:T0000001', 2400, 'The Miller Atlas, the Portuguese hemisphere', 'Lopo Homem, Pedro and Jorge Reinel, António de Holanda', 1519, '2021668720'),
    'mercator-1538.jpg': (WDL + '06:76:6:wdl_06766:am000289', 2400, 'World map on a double heart-shaped projection', 'Gerardus Mercator', 1538, '2021668435'),
    'desliens-1566.jpg': (WDL + '15:49:0:wdl_15490:T0000001', 2400, 'World map, south at the top', 'Nicolas Desliens', 1566, '2021668638'),
    'ricci-1602.jpg': ('gmd:gmd3:g3200:g3200:ex000006Za', 2400, 'Kunyu wanguo quantu', 'Matteo Ricci', 1602, '2010585650'),
    'japan-1671.jpg': (WDL + '11:85:1:wdl_11851:00000003', 2400, 'Map of the Whole World, with the peoples of forty countries', 'unknown, Japan', 1671, '2021668275'),
    'blaeu-1664.jpg': ('gmd:gmd3:g3200:g3200:ct000270', 2400, 'Nova et accuratissima totius terrarum orbis tabula', 'Joan Blaeu', 1664, '98687202'),
    'lotter-1775.jpg': (WDL + '00:00:7:wdl_00007:cart30733', 2400, 'Mappa totius mundi', "Tobias Lotter, after Guillaume de l'Isle", 1775, '2021668294'),
    'black-1840.jpg': (WDL + '17:58:5:wdl_17585:179', 2400, "The World, on Mercator's Projection", 'A & C Black; engraved by George Aikman', 1840, '2021668708'),
}

def fetch(out, name, scan, wide):
    path = os.path.join(out, name)
    for attempt in range(5):
        if not os.path.exists(path):
            subprocess.run(['curl', '-sSfL', '-m', '300', '-o', path, f'{IIIF}{scan}/full/{wide},/0/default.jpg'])
        try:                         # the server sometimes answers with a page, or half a picture
            with Image.open(path) as im:
                im.load()
                if im.width == wide:
                    return
        except Exception:
            pass
        if os.path.exists(path):
            os.remove(path)
        time.sleep(10 * (attempt + 1))
    raise SystemExit(f'{name}: the Library of Congress did not send the scan')

if __name__ == '__main__':
    out = os.path.join(sys.argv[1], 'maps', 'assets')
    os.makedirs(out, exist_ok=True)
    for name, (scan, wide, *_) in SCANS.items():
        fetch(out, name, scan, wide)
        print(name)
    rows = sorted({(when, what, who, item) for _, _, what, who, when, item in SCANS.values() if 'scan' not in what and 'right page' not in what})

    c = canvas.Canvas(os.path.join(out, 'map-timeline.pdf'), pagesize=A4, invariant=1)
    c.setFont('Helvetica-Bold', 20); c.drawString(60, 770, 'Twelve maps of the whole world')
    c.setFont('Helvetica', 11); c.drawString(60, 750, 'In the order they were first made. All scans: Library of Congress.')
    y = 710
    c.line(90, 60, 90, 725)
    for when, what, who, item in rows:
        c.circle(90, y + 4, 4, fill=1)
        c.setFont('Helvetica-Bold', 13); c.drawString(110, y, str(when))
        c.setFont('Helvetica', 11); c.drawString(160, y, what.replace(', left page', ''))
        c.setFont('Helvetica-Oblique', 9); c.drawString(160, y - 14, f'{who}. loc.gov/item/{item}')
        y -= 54
    c.save()

    d = Document()
    d.add_heading('Notes on the scans', 1)
    d.add_paragraph('Where each picture in "Who Drew the First Map of the World?" came from, and what was done to it. Nothing was retouched: the turns and crops are edits on the rows, so the files are as the Library sent them.')
    for name, (scan, wide, what, who, when, item) in SCANS.items():
        d.add_paragraph(f'{name}: {what}. {who}, {when}. {wide} pixels wide. https://www.loc.gov/item/{item}/', style='List Bullet')
    d.add_paragraph('The first scan of the 1507 map was 1,500 pixels wide and the word "America" could not be read in it. Row 2 uses the 6,000 pixel one.')
    d.save(os.path.join(out, 'scan-notes.docx'))
    print('map-timeline.pdf, scan-notes.docx')
