# 16/12 b: "encore plus impressionnante" retouch of the graded stills (never writes over its input).
#   python retouche.py <src.png (graded, 8 or 16 bits)> <dst dir> [profil]
# Writes <dst>/<name>_retouche.png (16 bits), <name>_retouche_8bits.png and <name>_retouche.jpg (quality 95).
# 'lueur' = optional warm glow of a sun just outside the frame. Steps, all resolution-independent (sizes in fractions of the image height):
#  1 detail: local contrast (large unsharp) + fine sharpening, weighted toward the bottom of the frame (foreground)
#  2 depth haze: warm/cool veil on the far, low-contrast, upper parts (mask from blurred luminance + height)
#  3 bloom/halation: highlights above a threshold, two blurred scales, tinted warm, added back
#  4 S-curve + split toning (shadows cool teal, highlights warm amber), small saturation gain in mids
#  5 light chromatic aberration growing toward the edges (R out, B in)
#  6 vignette (elliptical, soft)
#  7 fine luminance grain (deterministic seed)
import sys, os, numpy as np, cv2

PROFILS = {
    'toits': dict(detail=0.5, clarte=0.28, brume=0.05, brume_coul=(1.0, 0.82, 0.78), bloom=0.30, seuil=0.72, curve=0.45,
                  ombres=(-0.025, 0.004, 0.035), hautes=(0.015, 0.004, 0.0), sat=1.16, ca=0.0011, vign=0.36, grain=0.007,
                  lueur=(-0.15, 0.62, 0.75, 0.18, (1.0, 0.62, 0.42))),
    'coupeurs': dict(detail=0.45, clarte=0.25, brume=0.06, brume_coul=(0.90, 0.93, 1.0), bloom=0.55, seuil=0.62, curve=0.42,
                     ombres=(-0.022, 0.008, 0.035), hautes=(0.035, 0.012, -0.022), sat=1.14, ca=0.0010, vign=0.36, grain=0.007,
                     lueur=None),
    # image 5: warm ash monochrome (Mika's model: everything lit orange by the low sun)
    'cendre': dict(detail=0.4, clarte=0.22, brume=0.10, brume_coul=(1.0, 0.70, 0.45), bloom=0.60, seuil=0.60, curve=0.40,
                   ombres=(0.0, -0.004, -0.02), hautes=(0.03, 0.01, -0.03), sat=1.10, ca=0.0010, vign=0.42, grain=0.008,
                   lueur=None, mono=(0.72, (0.42, 0.22, 0.13), (1.0, 0.70, 0.42))),
    # image 1C v2: warm backlight, a lighter mono than 'cendre' (keeps S's and A's colours a little)
    'contrejour': dict(detail=0.45, clarte=0.25, brume=0.06, brume_coul=(1.0, 0.72, 0.5), bloom=0.65, seuil=0.62, curve=0.42,
                       ombres=(0.0, -0.004, -0.02), hautes=(0.03, 0.01, -0.03), sat=1.12, ca=0.0010, vign=0.40, grain=0.008,
                       lueur=None, mono=(0.55, (0.40, 0.20, 0.12), (1.0, 0.68, 0.38))),
}

def lum(x): return x[..., 2] * 0.2126 + x[..., 1] * 0.7152 + x[..., 0] * 0.0722          # BGR

def flou(x, frac, H):
    s = max(0.5, frac * H); return cv2.GaussianBlur(x, (0, 0), s)

def retouche(img, P):
    H, W = img.shape[:2]; x = img.astype(np.float32)
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]; xx = np.linspace(0, 1, W, dtype=np.float32)[None, :]
    # 1 detail (foreground weighted)
    poids = 0.55 + 0.45 * np.clip((yy - 0.35) / 0.5, 0, 1)
    gros = flou(x, 0.012, H); x = x + (x - gros) * (P['clarte'] * poids)[..., None]
    fin = flou(x, 0.0007, H); x = x + (x - fin) * (P['detail'] * poids)[..., None]
    x = np.clip(x, 0, 1)
    # 2 depth haze: far = smooth (low local contrast) and high in the frame
    L = lum(x); var = flou((L - flou(L, 0.01, H)) ** 2, 0.02, H)
    lisse = np.clip(1 - np.sqrt(var) / 0.04, 0, 1); haut = np.clip(1.15 - yy * 1.3, 0, 1)
    m = flou(lisse * haut, 0.03, H) * P['brume']
    hc = np.array(P['brume_coul'][::-1], np.float32) * np.clip(np.percentile(L, 92), 0.6, 1.0)
    x = x * (1 - m[..., None]) + hc * m[..., None]
    # 3 bloom / halation
    L = lum(x); hl = np.clip((L - P['seuil']) / (1 - P['seuil']), 0, 1)[..., None] * x
    b = flou(hl, 0.008, H) * 0.6 + flou(hl, 0.035, H) * 0.4
    b = b * np.array([0.80, 0.95, 1.12], np.float32)          # warm tint (BGR)
    x = 1 - (1 - x) * (1 - b * P['bloom'])                     # screen
    if os.environ.get('RT_RAYONS'):    # god rays: radial blur of the highlights away from the sun (u,v,strength)
        u, v, kr = (float(t) for t in os.environ['RT_RAYONS'].split(',')); L = lum(x)
        src = (np.clip((L - 0.72) / 0.28, 0, 1)[..., None] * x).astype(np.float32); acc = np.zeros_like(src); N = 40
        for i in range(N):
            sc_ = 1 + i * 0.022; M = np.float32([[sc_, 0, (1 - sc_) * u * W], [0, sc_, (1 - sc_) * v * H]])
            acc += cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * (1 - i / N)
        acc = acc / (N / 2) * np.array([0.55, 0.8, 1.15], np.float32)
        x = 1 - (1 - x) * (1 - np.clip(acc * kr, 0, 1))
    if os.environ.get('RT_LUEUR'):     # glow at the sun: u,v (frame fractions)
        t_ = [float(t) for t in os.environ['RT_LUEUR'].split(',')]; u, v = t_[:2]; P = dict(P, lueur=(u, v, t_[3] if len(t_) > 3 else 0.30, t_[2] if len(t_) > 2 else 0.45, (1.0, 0.55, 0.25)))
    if P.get('lueur'):          # low sun outside the frame: soft warm glow from its side
        u, v, rad, k, c = P['lueur']; d2 = ((xx - u) * W / H) ** 2 + (yy - v) ** 2
        gl = (np.exp(-d2 / (2 * rad * rad)) * k)[..., None] * np.array(c[::-1], np.float32)
        x = 1 - (1 - x) * (1 - gl)
    # 4 S-curve + split toning + mid saturation
    if P.get('mono'):           # warm gradient map blended over the image
        k, co, ch = P['mono']; L = lum(x)[..., None]; co = np.array(co[::-1], np.float32); ch = np.array(ch[::-1], np.float32)
        col = co * (1 - L) + ch * L; col = col / (lum(col)[..., None] + 1e-4); x = x * (1 - k) + np.clip(L * col, 0, 1) * k
    s = x * x * (3 - 2 * x); x = x + (s - x) * P['curve']
    L = lum(x)[..., None]; w_o = np.clip(1 - L / 0.45, 0, 1) ** 1.5; w_h = np.clip((L - 0.5) / 0.5, 0, 1) ** 1.2
    x = x + w_o * np.array(P['ombres'][::-1], np.float32) + w_h * np.array(P['hautes'][::-1], np.float32)
    g = lum(x)[..., None]; mid = 1 - np.abs(g - 0.5) * 2
    x = g + (x - g) * (1 + (P['sat'] - 1) * mid)
    x = np.clip(x, 0, 1)
    # 5 chromatic aberration (radial scale of R and B around the centre)
    def echelle(c, k):
        M = np.float32([[1 + k, 0, -k * W / 2], [0, 1 + k, -k * H / 2]])
        return cv2.warpAffine(c, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    r2 = ((xx - 0.5) ** 2 + (yy - 0.5) ** 2 * (H / W) ** 2) / 0.25; bord = np.clip(r2, 0, 1)
    R = echelle(x[..., 2], P['ca']); B = echelle(x[..., 0], -P['ca'])
    x[..., 2] = x[..., 2] * (1 - bord) + R * bord; x[..., 0] = x[..., 0] * (1 - bord) + B * bord
    # 6 vignette
    v = ((xx - 0.5) / 0.5) ** 2 * 0.85 + ((yy - 0.5) / 0.5) ** 2
    x = x * (1 - P['vign'] * np.clip(v, 0, 2) ** 1.3 / 2 ** 0.3)[..., None]
    # 7 grain (luminance, fine)
    rng = np.random.default_rng(1612); n = rng.standard_normal((H, W)).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), max(0.5, H / 2160 * 0.7)); n /= n.std() + 1e-6
    L = lum(x); amp = P['grain'] * (0.6 + 0.8 * np.sqrt(np.clip(L * (1 - L) * 4, 0, 1)))
    x = x + (n * amp)[..., None]
    return np.clip(x, 0, 1)

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]; prof = sys.argv[3] if len(sys.argv) > 3 else ('coupeurs' if 'img7' in src else 'toits')
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 4: im = im[..., :3]
    mx = 65535.0 if im.dtype == np.uint16 else 255.0
    out = retouche(im / mx, PROFILS[prof]); os.makedirs(dst, exist_ok=True)
    n = os.path.splitext(os.path.basename(src))[0] + '_retouche'
    cv2.imwrite(os.path.join(dst, n + '.png'), (out * 65535 + 0.5).astype(np.uint16))
    o8 = (out * 255 + 0.5).astype(np.uint8)
    cv2.imwrite(os.path.join(dst, n + '_8bits.png'), o8)
    cv2.imwrite(os.path.join(dst, n + '.jpg'), o8, [cv2.IMWRITE_JPEG_QUALITY, 95])
    if out.shape[1] > out.shape[0]:          # 16:9 -> also the 2.39:1 cinemascope variant, black bars (Mika's references 15/12)
        H, W = out.shape[:2]; h = int(round(W / 2.39 / 2)) * 2; c = float(os.environ.get('RT_239_CENTRE', '0.5'))
        y0 = int(np.clip(round(c * H - h / 2), 0, H - h)); lb = np.zeros_like(out); t = (H - h) // 2
        lb[t:t + h] = out[y0:y0 + h]
        cv2.imwrite(os.path.join(dst, n + '_239.png'), (lb * 65535 + 0.5).astype(np.uint16))
        l8 = (lb * 255 + 0.5).astype(np.uint8); cv2.imwrite(os.path.join(dst, n + '_239_8bits.png'), l8)
        cv2.imwrite(os.path.join(dst, n + '_239.jpg'), l8, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print('RETOUCHE', prof, src, '->', os.path.join(dst, n), im.shape, im.dtype)
