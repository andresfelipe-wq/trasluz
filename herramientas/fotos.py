"""Prepara las fotos: recorta tamaños y crea las versiones a contraluz. Uso: python fotos.py CARPETA_ORIGINALES SALIDA"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
ent, sal = Path(sys.argv[1]), Path(sys.argv[2])
N = {'dental-office-light':'lampara','dentist-and-patient':'charla','dentist-with-x-ray':'radiografia','dentist-holding-dental-tool':'espejo','dental-hygienist-pushing-buttons':'panel','dental-cast':'modelo','dental-casting':'modelo-manos','dentist-chair':'silla','dentists-office':'consultorio','dental-mirrors':'espejos','dental-picks':'instrumental','smiling-dentist':'sonrisa','portrait-of-dentist':'odontologo','dentist-water-sprayer':'agua','dentist-doing-checkup':'revision','dental-checkup':'paciente','woman-does-dental-work':'trabajo','dental-patient-point-of-view':'desde-la-silla'}
def tam(im, w): return im.resize((w, round(im.height*w/im.width)), Image.LANCZOS) if im.width > w else im
def ambar(im, g=1.7):
    a = np.asarray(im.convert('L'), dtype=np.float32)/255
    a = np.clip((a-.05)/.95, 0, 1)**g
    pts = [0,.25,.55,.8,1]
    c = [[10,4,2],[52,22,6],[120,60,18],[176,98,34],[222,146,62]]
    return Image.fromarray(np.stack([np.interp(a, pts, [p[k] for p in c]) for k in range(3)], -1).astype('uint8'))
for k, n in N.items():
    im = Image.open(ent/f'{k}.jpg').convert('RGB')
    tam(im, 1800).save(sal/f'{n}.webp', quality=78, method=5); tam(im, 900).save(sal/f'{n}-900.webp', quality=76, method=5)
for n, k, g in [('lampara','dental-office-light',2.6),('instrumental','dental-picks',1.1)]:
    im = ambar(Image.open(ent/f'{k}.jpg').convert('RGB'), g)
    tam(im, 1800).save(sal/f'{n}-ambar.webp', quality=78); tam(im, 900).save(sal/f'{n}-ambar-900.webp', quality=74)
