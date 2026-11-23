"""Contrôle des bruitages : refuse les sons qui « grésillent » (consigne d'Alexy, 23/11/2026).

  python scripts/sfx_controle.py            -> mesure public/sfx/ov/*.wav et signale ceux qui sont trop bruités

Un son est accepté s'il est tonal : planéité spectrale < 0.15 et moins de 30 % de l'énergie au-dessus de 5 kHz.
"""
import glob
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import stft

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def mesure(p):
    a, sr = sf.read(p)
    if a.ndim > 1:
        a = a.mean(1)
    f, _, Z = stft(a, sr, nperseg=min(1024, len(a)))
    S = np.abs(Z) + 1e-9
    flat = np.exp(np.mean(np.log(S), 0)) / np.mean(S, 0)
    loud = np.sqrt(np.mean(S ** 2, 0))
    return float(np.average(flat, weights=loud)), float((S[f > 5000] ** 2).sum() / (S ** 2).sum())


if __name__ == "__main__":
    mauvais = 0
    for p in sorted(glob.glob(os.path.join(ROOT, "public", "sfx", "ov", "*.wav"))):
        fl, hf = mesure(p)
        ok = fl < 0.15 and hf < 0.30
        mauvais += not ok
        print(f"{'ok ' if ok else 'NON'} {os.path.basename(p):24s} planéité {fl:.2f}  aigus {hf:.2f}")
    sys.exit(1 if mauvais else 0)
