import re
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

BLACK = RGBColor(0, 0, 0)
GRAY = RGBColor(70, 70, 70)
ROOT = Path(".")
OUT_DIR = ROOT / "docs" / "documentos-aparte"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def set_cell_shading(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill_hex)
    tcPr.append(shd)


def set_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), "BFBFBF")
        borders.append(el)
    tblPr.append(borders)


def configure_styles(doc):
    for style_name in ("Normal", "Heading 1", "Heading 2", "Heading 3", "List Bullet", "List Number"):
        if style_name not in doc.styles:
            continue
        style = doc.styles[style_name]
        style.font.name = "Arial"
        style.font.color.rgb = BLACK
        if style_name == "Normal":
            style.font.size = Pt(12)
            style.paragraph_format.line_spacing = 1.15
            style.paragraph_format.space_after = Pt(6)
        elif style_name == "Heading 1":
            style.font.size = Pt(14)
            style.font.bold = True
            style.paragraph_format.space_before = Pt(14)
            style.paragraph_format.space_after = Pt(6)
        elif style_name == "Heading 2":
            style.font.size = Pt(12)
            style.font.bold = True
            style.paragraph_format.space_before = Pt(10)
            style.paragraph_format.space_after = Pt(4)
        elif style_name == "Heading 3":
            style.font.size = Pt(12)
            style.font.bold = True
            style.font.italic = True
            style.paragraph_format.space_before = Pt(8)
            style.paragraph_format.space_after = Pt(3)

    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)


def add_formatted_runs(p, text, base_size=12, base_color=BLACK, base_bold=False):
    # Strip markdown links [label](url) -> label (url) or label
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1", text)
    # Tokenize **bold** and `code` cleanly (NO raw backticks in output)
    pattern = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`)")
    pos = 0
    for match in pattern.finditer(text):
        if match.start() > pos:
            r = p.add_run(text[pos:match.start()])
            r.font.name = "Arial"
            r.font.size = Pt(base_size)
            r.font.color.rgb = base_color
            r.font.bold = base_bold
        token = match.group(0)
        if token.startswith("**"):
            r = p.add_run(token[2:-2].replace("`", ""))
            r.font.name = "Arial"
            r.font.size = Pt(base_size)
            r.font.color.rgb = base_color
            r.font.bold = True
        else:
            r = p.add_run(token[1:-1])
            r.font.name = "Arial"
            r.font.size = Pt(base_size)
            r.font.color.rgb = base_color
            r.font.bold = base_bold
        pos = match.end()
    if pos < len(text):
        r = p.add_run(text[pos:].replace("`", ""))
        r.font.name = "Arial"
        r.font.size = Pt(base_size)
        r.font.color.rgb = base_color
        r.font.bold = base_bold


def add_cover(doc, title, subtitle):
    p0 = doc.add_paragraph()
    p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p0.paragraph_format.space_before = Pt(36)
    add_formatted_runs(p0, "SERVICIO NACIONAL DE APRENDIZAJE — SENA", 14, BLACK, True)

    p1 = doc.add_paragraph()
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_formatted_runs(p1, "Programa de Formación: Análisis y Desarrollo de Software (ADSO)", 12, BLACK, False)

    p2 = doc.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_before = Pt(42)
    add_formatted_runs(p2, title, 16, BLACK, True)

    p3 = doc.add_paragraph()
    p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p3.paragraph_format.space_after = Pt(36)
    add_formatted_runs(p3, subtitle, 12, GRAY, False)

    meta = [
        ("Proyecto Formativo", "Proyecto #11 — Forma: Plataforma de seguimiento de proyectos de aprendices"),
        ("Autor", "Carlos Stiven Gutiérrez Ramírez"),
        ("Ficha de Formación", "3407799"),
        ("Repositorio GitHub", "https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices"),
        ("Fecha de Entrega", "Diciembre de 2026"),
        ("Versión del Documento", "2.0 — Línea Base Verificada"),
    ]
    tbl = doc.add_table(rows=len(meta), cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)
    for i, (k, v) in enumerate(meta):
        c0, c1 = tbl.rows[i].cells
        set_cell_shading(c0, "ECEEF4")
        p_k = c0.paragraphs[0]
        p_k.paragraph_format.space_after = Pt(2)
        add_formatted_runs(p_k, k, 11, BLACK, True)
        p_v = c1.paragraphs[0]
        p_v.paragraph_format.space_after = Pt(2)
        add_formatted_runs(p_v, v, 11, BLACK, False)

    doc.add_page_break()


def render_table(doc, rows_raw):
    parsed = []
    for line in rows_raw:
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if all(re.match(r"^:?-{2,}:?$", c) for c in cells):
            continue
        parsed.append(cells)
    if not parsed:
        return
    cols = max(len(r) for r in parsed)
    tbl = doc.add_table(rows=len(parsed), cols=cols)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)
    for r_idx, row in enumerate(parsed):
        for c_idx in range(cols):
            val = row[c_idx] if c_idx < len(row) else ""
            cell = tbl.rows[r_idx].cells[c_idx]
            if r_idx == 0:
                set_cell_shading(cell, "E6E8F0")
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            add_formatted_runs(p, val, 10, BLACK, r_idx == 0)
    doc.add_paragraph()


def append_markdown(doc, md_path, extra_images=None):
    lines = md_path.read_text(encoding="utf-8").splitlines()
    i = 0
    in_code = False
    code_buf = []
    fig_counter = 1

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("```"):
            if not in_code:
                in_code = True
                code_buf = []
            else:
                in_code = False
                p = doc.add_paragraph()
                p.paragraph_format.left_indent = Inches(0.25)
                p.paragraph_format.space_after = Pt(6)
                r = p.add_run("\n".join(code_buf))
                r.font.name = "Arial"
                r.font.size = Pt(10)
                r.font.color.rgb = BLACK
            i += 1
            continue

        if in_code:
            code_buf.append(line.replace("`", ""))
            i += 1
            continue

        if stripped == "---" or not stripped:
            i += 1
            continue

        if stripped.startswith("|") and "|" in stripped[1:]:
            tbl_lines = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                tbl_lines.append(lines[i])
                i += 1
            render_table(doc, tbl_lines)
            continue

        # Image markdown ![alt](path)
        img_m = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)$", stripped)
        if img_m:
            alt, rel = img_m.group(1), img_m.group(2)
            img_path = (md_path.parent / rel).resolve()
            if img_path.exists():
                p_img = doc.add_paragraph()
                p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_img.add_run().add_picture(str(img_path), width=Inches(6.2))
                p_cap = doc.add_paragraph()
                p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_formatted_runs(p_cap, f"Figura {fig_counter}. {alt or img_path.name}", 10, GRAY, False)
                fig_counter += 1
            i += 1
            continue

        if stripped.startswith("# "):
            p = doc.add_paragraph(style="Heading 1")
            add_formatted_runs(p, stripped[2:], 14, BLACK, True)
        elif stripped.startswith("## "):
            p = doc.add_paragraph(style="Heading 2")
            add_formatted_runs(p, stripped[3:], 12, BLACK, True)
        elif stripped.startswith("### ") or stripped.startswith("#### "):
            text = re.sub(r"^#{3,4}\s+", "", stripped)
            p = doc.add_paragraph(style="Heading 3")
            add_formatted_runs(p, text, 12, BLACK, True)
        elif stripped.startswith("> "):
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            add_formatted_runs(p, stripped[2:], 11, GRAY, False)
        elif re.match(r"^[-*]\s+", stripped):
            p = doc.add_paragraph(style="List Bullet")
            add_formatted_runs(p, re.sub(r"^[-*]\s+", "", stripped), 12, BLACK, False)
        elif re.match(r"^\d+\.\s+", stripped):
            p = doc.add_paragraph(style="List Number")
            add_formatted_runs(p, re.sub(r"^\d+\.\s+", "", stripped), 12, BLACK, False)
        else:
            p = doc.add_paragraph()
            add_formatted_runs(p, stripped, 12, BLACK, False)

        i += 1

    if extra_images:
        for caption, rel in extra_images:
            img_path = ROOT / rel
            if img_path.exists():
                p_img = doc.add_paragraph()
                p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_img.add_run().add_picture(str(img_path), width=Inches(6.2))
                p_cap = doc.add_paragraph()
                p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_formatted_runs(p_cap, f"Figura {fig_counter}. {caption}", 10, GRAY, False)
                fig_counter += 1


def build_doc(out_path, title, subtitle, sources_and_images):
    doc = Document()
    configure_styles(doc)
    add_cover(doc, title, subtitle)
    for idx, (md_rel, imgs) in enumerate(sources_and_images):
        if idx > 0:
            doc.add_page_break()
        append_markdown(doc, ROOT / md_rel, imgs)
    doc.save(str(out_path))
    print("Generado:", out_path)


DIAGRAMS = [
    ("Arquitectura en capas y seguridad de Forma", "docs/diagramas/01-arquitectura.png"),
    ("Modelo Entidad-Relación de 14 tablas en PostgreSQL", "docs/diagramas/02-modelo-er.png"),
    ("Diagrama de Clases del Dominio UML", "docs/diagramas/03-diagrama-uml.png"),
    ("Diagrama de Casos de Uso UML (CU-01 a CU-37)", "docs/diagramas/04-casos-de-uso.png"),
    ("Diagrama de Secuencia: Evidencias (PDF/Magic Bytes) y Chatbot IA", "docs/diagramas/05-secuencia-ia-evidencias.png"),
]

SCREENSHOTS = [
    ("Dashboard principal (Tema oscuro M3 Expressive OKLCH)", "docs/prototipo-capturas/01-dashboard.png"),
    ("Listado de proyectos formativos", "docs/prototipo-capturas/02-proyectos.png"),
    ("Tablero Kanban de 4 columnas", "docs/prototipo-capturas/03-kanban.png"),
    ("Gestión de equipos y cuentas", "docs/prototipo-capturas/04-equipos.png"),
    ("Entregables y evidencias en escritorio", "docs/prototipo-capturas/05-evidencias-desktop.png"),
    ("Evidencias en resolución móvil 390 px sin desbordamiento", "docs/prototipo-capturas/06-evidencias-movil-390px.png"),
    ("Asistente de IA contextual", "docs/prototipo-capturas/07-asistente-ia.png"),
    ("Dashboard en tema claro OKLCH", "docs/prototipo-capturas/08-dashboard-tema-claro.png"),
    ("Chatbot contextual por rol (Copiloto / Tutor)", "docs/prototipo-capturas/09-chatbot-roles.png"),
    ("Panel de configuración Google AI Studio (Flash-Lite)", "docs/prototipo-capturas/10-config-google-ai-studio.png"),
]


if __name__ == "__main__":
    build_doc(
        OUT_DIR / "01_Plan_Scrum_y_Rubrica.docx",
        "Especificación Funcional (IEEE 830), Historias de Usuario, Casos de Uso y Plan Scrum",
        "40 RF · 10 RNF (ISO/IEC 25010) · 37 HU/CU · Trazabilidad 1:1 End-to-End",
        [("docs/fuentes-markdown/01-especificacion-funcional-y-scrum.md", None)],
    )
    build_doc(
        OUT_DIR / "02_Arquitectura_BD_y_UML.docx",
        "Arquitectura de Software, Modelo Entidad-Relación (14 Tablas) y Diagramas UML",
        "Capas React/Express/PostgreSQL, Seguridad AES-256-GCM, Rate Limiting y Secuencia",
        [("docs/fuentes-markdown/02-arquitectura-bd-y-uml.md", DIAGRAMS)],
    )
    build_doc(
        OUT_DIR / "03_Diseno_API_y_Plan_Pruebas.docx",
        "Diseño de API REST (OpenAPI 3.0.3), Cooldowns y Plan de Pruebas QA",
        "30 Rutas / 34 Operaciones, Políticas 429/Retry-After y Evidencia Real Ejecutada",
        [("docs/fuentes-markdown/03-api-rest-y-plan-de-pruebas.md", None)],
    )
    build_doc(
        OUT_DIR / "04_Bitacora_IA_y_Prompts.docx",
        "Uso Responsable de Inteligencia Artificial, Chatbot por Rol y Bitácora de Prompts",
        "Google AI Studio Flash-Lite, Fallback, Anti-Prompt-Injection y M3 Expressive OKLCH",
        [("docs/fuentes-markdown/04-uso-ia-y-bitacora-prompts.md", None)],
    )
    build_doc(
        OUT_DIR / "05_Prototipo_Backlog_y_Evidencias.docx",
        "Prototipo Propio, Backlog Priorizado, Evidencias Gráficas y Sustentación",
        "10 Capturas Verificadas (1280x800 y 390x844), 8 PRs en GitHub y Guion Técnico",
        [("docs/fuentes-markdown/05-prototipo-backlog-y-evidencias.md", SCREENSHOTS)],
    )
    build_doc(
        OUT_DIR / "06_Riesgos_Gobernanza_Legal_y_ADRs.docx",
        "Matriz de Riesgos, Decisiones de Arquitectura (ADRs), Marco Legal y Referencias APA 7",
        "Riesgos RIE-XX, 8 ADRs, Ley 1581/2012, Ley 527/1999, Licenciamiento y Costos",
        [("docs/fuentes-markdown/06-riesgos-gobernanza-legal-y-adrs.md", None)],
    )
    build_doc(
        ROOT / "docs" / "SRS_Forma_Proyecto_11.docx",
        "Especificación de Requisitos de Software (SRS IEEE 830) e Informe Técnico Maestro",
        "Forma — Plataforma de Seguimiento de Proyectos de Aprendices (Proyecto #11 ADSO · SENA)",
        [
            ("docs/fuentes-markdown/01-especificacion-funcional-y-scrum.md", None),
            ("docs/fuentes-markdown/02-arquitectura-bd-y-uml.md", DIAGRAMS),
            ("docs/fuentes-markdown/03-api-rest-y-plan-de-pruebas.md", None),
            ("docs/fuentes-markdown/04-uso-ia-y-bitacora-prompts.md", None),
            ("docs/fuentes-markdown/05-prototipo-backlog-y-evidencias.md", SCREENSHOTS),
            ("docs/fuentes-markdown/06-riesgos-gobernanza-legal-y-adrs.md", None),
        ],
    )
