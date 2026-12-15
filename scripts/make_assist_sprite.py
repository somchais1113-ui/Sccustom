"""Build six registered, transparent frames for SCCUSTOM's original red mascot."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math

CELL = 224
ROOT = Path(__file__).resolve().parents[1]

def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def glossy_body():
    # All expressions use the same silhouette, origin and lighting.
    im = Image.new("RGBA", (CELL, CELL))
    pixels = im.load()
    cx, cy, r = 112, 112, 97
    for y in range(CELL):
        for x in range(CELL):
            dx, dy = (x-cx)/r, (y-cy)/r
            distance = math.hypot(dx, dy)
            alpha = int(max(0, min(1, (1-distance)*r+.5))*255)
            if not alpha:
                continue
            light = min(1, math.hypot(dx+.35, dy+.57)/1.42)
            if light < .50:
                color = mix((255, 150, 144), (246, 63, 81), light/.50)
            else:
                color = mix((246, 63, 81), (174, 14, 45), (light-.50)/.50)
            # Darker lower edge, with a subtle red rim.
            shade = max(0, min(1, (distance-.89)*8)) * max(0, dy) * .17
            color = mix(color, (113, 5, 36), shade)
            pixels[x,y] = (*color,alpha)
    shine = Image.new("RGBA", (CELL,CELL))
    d = ImageDraw.Draw(shine)
    d.ellipse((45,35,104,58), fill=(255,237,226,135))
    shine = shine.rotate(16,resample=Image.Resampling.BICUBIC,center=(75,47))
    shine=shine.filter(ImageFilter.GaussianBlur(1.4))
    im.alpha_composite(shine)
    return im

def face(frame, base):
    im=base.copy()
    d=ImageDraw.Draw(im)
    happy=frame in (1,3)
    eye_height={0:43,1:43,2:14,3:0,4:25,5:43}[frame]
    for x in (81,143):
        if eye_height:
            y=107
            d.ellipse((x-19,y-eye_height/2+2,x+19,y+eye_height/2+2),fill=(132,16,43,120))
            d.ellipse((x-18,y-eye_height/2,x+18,y+eye_height/2),fill=(255,250,244,255))
            pupil_h=min(eye_height*.69,28)
            d.ellipse((x-10,y-pupil_h/2,x+10,y+pupil_h/2),fill=(61,20,33,255))
            if eye_height>18:
                d.ellipse((x-6,y-pupil_h/2+3,x+.5,y-pupil_h/2+9.5),fill=(255,255,255,255))
        else:
            d.arc((x-18,98,x+18,118),190,350,fill=(87,13,36,255),width=6)
    # A little blush under each eye.
    d.ellipse((48,134,70,146),fill=(255,157,164,225))
    d.ellipse((154,134,176,146),fill=(255,157,164,225))
    if happy:
        d.rounded_rectangle((94,134,130,158),radius=13,fill=(102,12,34,255))
        d.rounded_rectangle((99,136,125,142),radius=3,fill=(255,249,238,255))
        d.ellipse((101,150,123,158),fill=(245,88,114,255))
    else:
        d.arc((99,128,125,147),15,165,fill=(92,13,35,255),width=5)
    return im

if __name__ == "__main__":
    sprite=Image.new("RGBA",(CELL*3,CELL*2))
    body=glossy_body()
    for frame in range(6):
        sprite.alpha_composite(face(frame,body),((frame%3)*CELL,(frame//3)*CELL))
    target=ROOT/"assets/sc-mascot-sprite.png"
    sprite.save(target,optimize=True)
    print(target,sprite.size)
