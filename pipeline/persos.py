"""Personnages vectoriels animables (toujours identiques d'une vidéo à l'autre).

Chaque personnage est un SVG (viewBox 0 0 300 620) dont les pièces ont des ids préfixés par l'instance :
  {p}-body (tout), {p}-head, {p}-arm-l, {p}-arm-r, {p}-brows, {p}-eyes, {p}-lids,
  {p}-mouth-smile / -flat / -frown / -o / -open, {p}-phone (téléphone tenu à l'oreille), {p}-tool
"""

TYPES = {
    # artisan "toi" : la mascotte Volt
    "toi":      {"kind": "artisan", "helmet": "#FFC93C", "vest": "#2F6BFF", "shirt": "#FFB703", "pants": "#1E3A8A", "skin": "#F4C9A0"},
    # le concurrent
    "lui":      {"kind": "artisan", "helmet": "#F5F5F5", "vest": "#FF7A1A", "shirt": "#374151", "pants": "#334155", "skin": "#E8B48A"},
    "cliente":  {"kind": "femme",   "hair": "#3B2418", "top": "#FF6B57", "pants": "#3B4A6B", "skin": "#F2C6A4"},
    "client":   {"kind": "homme",   "hair": "#5B3A1E", "top": "#22A06B", "pants": "#2B3245", "skin": "#D9A27A"},
}

OUT = "#1F2937"


def _face(p, c, cy=150):
    """Yeux, sourcils, bouches et joues, centrés en x=150."""
    return f"""
      <ellipse cx="112" cy="{cy+28}" rx="13" ry="7" fill="#F28B82" opacity=".5"/>
      <ellipse cx="188" cy="{cy+28}" rx="13" ry="7" fill="#F28B82" opacity=".5"/>
      <g id="{p}-brows">
        <rect class="brow-l" x="110" y="{cy-34}" width="30" height="8" rx="4" fill="{OUT}"/>
        <rect class="brow-r" x="160" y="{cy-34}" width="30" height="8" rx="4" fill="{OUT}"/>
      </g>
      <g id="{p}-eyes">
        <ellipse cx="127" cy="{cy}" rx="15" ry="17" fill="#fff" stroke="{OUT}" stroke-width="4"/>
        <ellipse cx="173" cy="{cy}" rx="15" ry="17" fill="#fff" stroke="{OUT}" stroke-width="4"/>
        <g class="pupils"><circle cx="129" cy="{cy+3}" r="8" fill="{OUT}"/><circle cx="175" cy="{cy+3}" r="8" fill="{OUT}"/>
          <circle cx="132" cy="{cy-1}" r="3" fill="#fff"/><circle cx="178" cy="{cy-1}" r="3" fill="#fff"/></g>
        <g id="{p}-lids"><ellipse cx="127" cy="{cy}" rx="17" ry="19" fill="{c['skin']}" stroke="{OUT}" stroke-width="4"/>
          <ellipse cx="173" cy="{cy}" rx="17" ry="19" fill="{c['skin']}" stroke="{OUT}" stroke-width="4"/></g>
      </g>
      <g transform="translate(150 {cy+42})">
        <path id="{p}-mouth-smile" d="M-20 -4 Q0 16 20 -4" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>
        <path id="{p}-mouth-flat" d="M-14 2 H14" stroke="{OUT}" stroke-width="5" stroke-linecap="round" opacity="0"/>
        <path id="{p}-mouth-frown" d="M-18 8 Q0 -8 18 8" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round" opacity="0"/>
        <ellipse id="{p}-mouth-o" cx="0" cy="4" rx="10" ry="13" fill="#7F1D1D" stroke="{OUT}" stroke-width="4" opacity="0"/>
        <path id="{p}-mouth-open" d="M-22 -4 Q0 30 22 -4 Q0 2 -22 -4 Z" fill="#7F1D1D" stroke="{OUT}" stroke-width="4" stroke-linejoin="round" opacity="0"/>
      </g>"""


def _arms(p, sleeve, skin, hand_extra_r=""):
    # bras pendants ; pivot des épaules : (92,250) et (208,250)
    return f"""
    <g id="{p}-arm-l">
      <rect x="76" y="244" width="32" height="118" rx="16" fill="{sleeve}" stroke="{OUT}" stroke-width="4"/>
      <circle cx="92" cy="368" r="18" fill="{skin}" stroke="{OUT}" stroke-width="4"/>
    </g>
    <g id="{p}-arm-r">
      {hand_extra_r}
      <rect x="192" y="244" width="32" height="118" rx="16" fill="{sleeve}" stroke="{OUT}" stroke-width="4"/>
      <circle cx="208" cy="368" r="18" fill="{skin}" stroke="{OUT}" stroke-width="4"/>
      <g id="{p}-phone" opacity="0"><rect x="196" y="344" width="26" height="44" rx="6" fill="#111827" stroke="#fff" stroke-width="2"/></g>
    </g>"""


def artisan(p, c):
    tool = f'<g id="{p}-tool"><rect x="203" y="372" width="10" height="56" rx="3" fill="#9CA3AF"/><rect x="198" y="352" width="20" height="32" rx="7" fill="#EF4444" stroke="{OUT}" stroke-width="3"/></g>'
    return f"""<svg viewBox="0 0 300 620" xmlns="http://www.w3.org/2000/svg" overflow="visible"><g id="{p}-body">
    <ellipse cx="150" cy="606" rx="96" ry="12" fill="#000" opacity=".22"/>
    <rect x="112" y="440" width="34" height="150" rx="14" fill="{c['pants']}" stroke="{OUT}" stroke-width="4"/>
    <rect x="154" y="440" width="34" height="150" rx="14" fill="{c['pants']}" stroke="{OUT}" stroke-width="4"/>
    <rect x="100" y="578" width="50" height="22" rx="10" fill="#111827"/><rect x="150" y="578" width="50" height="22" rx="10" fill="#111827"/>
    {_arms(p, c['shirt'], c['skin'], tool)}
    <rect x="98" y="236" width="104" height="220" rx="30" fill="{c['shirt']}" stroke="{OUT}" stroke-width="5"/>
    <path d="M104 262 H196 V430 Q196 452 174 452 H126 Q104 452 104 430 Z" fill="{c['vest']}" stroke="{OUT}" stroke-width="5"/>
    <rect x="104" y="330" width="92" height="14" fill="#E5E7EB" opacity=".9"/><rect x="104" y="384" width="92" height="14" fill="#E5E7EB" opacity=".9"/>
    <rect x="138" y="226" width="24" height="20" fill="{c['skin']}"/>
    <g id="{p}-head">
      <circle cx="150" cy="160" r="72" fill="{c['skin']}" stroke="{OUT}" stroke-width="5"/>
      <circle cx="78" cy="166" r="13" fill="{c['skin']}" stroke="{OUT}" stroke-width="4"/><circle cx="222" cy="166" r="13" fill="{c['skin']}" stroke="{OUT}" stroke-width="4"/>
      {_face(p, c)}
      <path d="M80 128 Q80 62 150 58 Q220 62 220 128 Z" fill="{c['helmet']}" stroke="{OUT}" stroke-width="5"/>
      <rect x="64" y="120" width="172" height="18" rx="9" fill="{c['helmet']}" stroke="{OUT}" stroke-width="5"/>
      <path d="M158 72 L142 96 H153 L148 112 L166 88 H155 Z" fill="{OUT}" opacity=".85"/>
    </g>
  </g></svg>"""


def civil(p, c, femme=True):
    hair_back = (f'<circle cx="150" cy="70" r="34" fill="{c["hair"]}" stroke="{OUT}" stroke-width="4"/>'
                 if femme else "")
    hair_front = (f'<path d="M78 150 Q74 76 150 78 Q226 76 222 150 Q206 108 150 106 Q96 106 78 150 Z" fill="{c["hair"]}" stroke="{OUT}" stroke-width="4"/>')
    return f"""<svg viewBox="0 0 300 620" xmlns="http://www.w3.org/2000/svg" overflow="visible"><g id="{p}-body">
    <ellipse cx="150" cy="606" rx="90" ry="12" fill="#000" opacity=".22"/>
    <rect x="114" y="430" width="32" height="160" rx="14" fill="{c['pants']}" stroke="{OUT}" stroke-width="4"/>
    <rect x="154" y="430" width="32" height="160" rx="14" fill="{c['pants']}" stroke="{OUT}" stroke-width="4"/>
    <rect x="104" y="580" width="46" height="20" rx="10" fill="#111827"/><rect x="150" y="580" width="46" height="20" rx="10" fill="#111827"/>
    {_arms(p, c['top'], c['skin'])}
    <rect x="100" y="236" width="100" height="210" rx="34" fill="{c['top']}" stroke="{OUT}" stroke-width="5"/>
    <rect x="138" y="226" width="24" height="20" fill="{c['skin']}"/>
    <g id="{p}-head">
      {hair_back}
      <circle cx="150" cy="160" r="70" fill="{c['skin']}" stroke="{OUT}" stroke-width="5"/>
      {hair_front}
      {_face(p, c)}
    </g>
  </g></svg>"""


def svg(p, qui):
    c = TYPES[qui]
    if c["kind"] == "artisan":
        return artisan(p, c)
    return civil(p, c, femme=(c["kind"] == "femme"))


# Poses : angles des bras (gauche, droit) + téléphone/outil visibles
POSES = {
    "bras_bas":   {"l": 6,   "r": -6,   "phone": 0, "tool": 1},
    "explique":   {"l": 10,  "r": -100, "phone": 0, "tool": 1},
    "pointe":     {"l": 8,   "r": -160, "phone": 0, "tool": 0},
    "telephone":  {"l": 6,   "r": -150, "phone": 1, "tool": 0},
    "joie":       {"l": 145, "r": -145, "phone": 0, "tool": 0},
    "desespoir":  {"l": 155, "r": -155, "phone": 0, "tool": 0},
    "pouce":      {"l": 8,   "r": -88,  "phone": 0, "tool": 0},
    "hausse":     {"l": 60,  "r": -60,  "phone": 0, "tool": 0},
}
# Expressions : bouche + sourcils (rotation gauche/droite, décalage y) + taille des yeux
EXPRESSIONS = {
    "neutre":  {"mouth": "flat",  "bl": 0,   "br": 0,   "by": 0,   "eye": 1},
    "content": {"mouth": "smile", "bl": 0,   "br": 0,   "by": -4,  "eye": 1},
    "triste":  {"mouth": "frown", "bl": -14, "br": 14,  "by": 2,   "eye": 0.95},
    "surpris": {"mouth": "o",     "bl": 0,   "br": 0,   "by": -12, "eye": 1.15},
    "fache":   {"mouth": "frown", "bl": 16,  "br": -16, "by": 4,   "eye": 0.95},
    "ravi":    {"mouth": "open",  "bl": 0,   "br": 0,   "by": -8,  "eye": 1.05},
    "parle":   {"mouth": "open",  "bl": 0,   "br": 0,   "by": -4,  "eye": 1},
}
