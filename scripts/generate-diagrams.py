from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path("docs/diagramas")
OUT.mkdir(parents=True, exist_ok=True)

BG = (248, 249, 252)
CARD = (255, 255, 255)
BORDER = (196, 202, 218)
TEXT = (24, 28, 42)
MUTED = (88, 96, 118)
VIOLET = (101, 68, 196)
VIOLET_BG = (239, 234, 254)
TEAL = (14, 124, 96)
TEAL_BG = (224, 246, 238)
BLUE = (30, 102, 198)
BLUE_BG = (229, 240, 254)
AMBER = (168, 94, 18)
AMBER_BG = (253, 241, 224)


def load_font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/segoeui.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


F_TITLE = load_font(34, True)
F_SUB = load_font(20, False)
F_HEAD = load_font(22, True)
F_BODY = load_font(17, False)
F_SMALL = load_font(15, False)


def box(draw, xy, title, lines, accent=VIOLET, fill=CARD, header_bg=VIOLET_BG):
    x1, y1, x2, y2 = xy
    draw.rounded_rectangle([x1, y1, x2, y2], radius=14, fill=fill, outline=accent, width=3)
    draw.rounded_rectangle([x1 + 2, y1 + 2, x2 - 2, y1 + 44], radius=12, fill=header_bg)
    draw.rectangle([x1 + 2, y1 + 28, x2 - 2, y1 + 44], fill=header_bg)
    draw.text((x1 + 16, y1 + 10), title, fill=accent, font=F_HEAD)
    y = y1 + 56
    for line in lines:
        draw.text((x1 + 16, y), line, fill=TEXT, font=F_BODY)
        y += 24


def arrow(draw, p1, p2, label="", color=MUTED):
    draw.line([p1, p2], fill=color, width=3)
    x1, y1 = p1
    x2, y2 = p2
    dx, dy = x2 - x1, y2 - y1
    length = max((dx * dx + dy * dy) ** 0.5, 1)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    tip = (x2, y2)
    left = (x2 - ux * 12 + px * 6, y2 - uy * 12 + py * 6)
    right = (x2 - ux * 12 - px * 6, y2 - uy * 12 - py * 6)
    draw.polygon([tip, left, right], fill=color)
    if label:
        mx, my = (x1 + x2) // 2, (y1 + y2) // 2
        draw.rectangle([mx - 58, my - 14, mx + 58, my + 12], fill=BG)
        draw.text((mx - 52, my - 11), label, fill=color, font=F_SMALL)


def draw_architecture():
    img = Image.new("RGB", (1920, 960), BG)
    d = ImageDraw.Draw(img)
    d.text((60, 34), "Forma — Arquitectura en Capas y Seguridad (Proyecto #11 ADSO)", fill=TEXT, font=F_TITLE)
    d.text((60, 78), "React 19.3 + M3 Expressive OKLCH + GSAP  |  Express 5.3 + RateLimit/AES-256-GCM  |  PostgreSQL 14-19 / PGlite 19.0", fill=MUTED, font=F_SUB)

    box(d, (60, 140, 560, 880), "1. Presentacion (React 19 + Vite 8)", [
        "App.jsx: Shell, Tema Claro/Oscuro OKLCH",
        "Dashboard Bento + Grafico SVG + GSAP",
        "RoleChatbot (Copiloto / Tutor) + Escape",
        "modules.jsx: Kanban DnD, Equipos, Evidencias",
        "PreviewDialog (PDF inline / Imagen / Texto)",
        "useCooldown.js: Cuenta regresiva 429",
        "api.js: Fetch same-origin + Retry-After + 401",
    ], accent=VIOLET, header_bg=VIOLET_BG)

    box(d, (650, 140, 1260, 880), "2. API REST y Seguridad (Express 5.3)", [
        "Middleware: CSP, HSTS, Origin/Referer, JSON Obj",
        "rateLimit.js: 7 limitadores + Cooldowns (429)",
        "auth.js: scrypt (N=32768), HttpOnly SHA-256",
        "crypto.js: Cifrado AES-256-GCM (enc:v1:)",
        "validation.js: Longitudes, fechas, allowlists",
        "projects.js + workspace.js: RBAC y aislamiento",
        "evidences.js: Magic Bytes + bytea <= 10 MB",
        "ai.js: Flash-Lite Fallback + Anti-Injection",
        "docs.js: OpenAPI 3.0.3 (30 rutas / 34 ops)",
    ], accent=BLUE, header_bg=BLUE_BG)

    box(d, (1350, 140, 1860, 520), "3. Persistencia (14 Tablas · 14 Indices)", [
        "PostgreSQL 17 (Docker) / PGlite 19.0 (local)",
        "users, sessions, teams, team_members",
        "projects, tasks, task_comments",
        "deliverables, evidences (bytea), evidence_reviews",
        "activity, ai_drafts, app_metadata, app_settings",
        "Transacciones ACID + bloqueos ordenados",
    ], accent=TEAL, header_bg=TEAL_BG)

    box(d, (1350, 560, 1860, 880), "4. Proveedores Externos (Opcional)", [
        "Google AI Studio (Gemini Flash-Lite)",
        "Fallback automatico 404/429/503 + Cache TTL",
        "OpenAI Chat Completions compatible",
        "Plantilla contextual local (0 costo offline)",
        "Contexto aislado <contexto_bd_no_confiable>",
    ], accent=AMBER, header_bg=AMBER_BG)

    arrow(d, (560, 480), (650, 480), "REST JSON", BLUE)
    arrow(d, (1260, 330), (1350, 330), "SQL $1..$N", TEAL)
    arrow(d, (1260, 700), (1350, 700), "HTTPS TLS", AMBER)
    img.save(OUT / "01-arquitectura.png")


def draw_er():
    img = Image.new("RGB", (2280, 1520), BG)
    d = ImageDraw.Draw(img)
    d.text((60, 30), "Forma — Modelo Entidad-Relacion (14 Tablas y 14 Indices en PostgreSQL)", fill=TEXT, font=F_TITLE)
    d.text((60, 74), "Integridad referencial con ON DELETE CASCADE / SET NULL y almacenamiento binario bytea", fill=MUTED, font=F_SUB)

    tables = [
        ("users", (60, 140, 460, 370), ["PK id (text)", "UQ email, role (instructor|learner)", "name, initials, color, password_hash"], VIOLET, VIOLET_BG),
        ("sessions", (60, 420, 460, 580), ["PK token_hash (text)", "FK user_id -> users", "expires_at (timestamptz)"], VIOLET, VIOLET_BG),
        ("teams", (560, 140, 960, 320), ["PK id (text)", "name, description, color"], BLUE, BLUE_BG),
        ("team_members", (560, 370, 960, 550), ["PK (team_id, user_id)", "FK team_id, FK user_id", "responsibility"], BLUE, BLUE_BG),
        ("projects", (1060, 140, 1520, 440), ["PK id (text)", "FK team_id -> teams", "name, description, category", "ficha, sprint, status, due_date", "color, icon, created_at"], TEAL, TEAL_BG),
        ("tasks", (1620, 140, 2180, 450), ["PK id (text)", "FK project_id, FK assignee_id", "title, description, status, priority", "due_date, blocked_reason", "created_at, updated_at"], TEAL, TEAL_BG),
        ("task_comments", (1620, 510, 2180, 700), ["PK id (text)", "FK task_id -> tasks", "FK author_id -> users", "body, created_at"], TEAL, TEAL_BG),
        ("deliverables", (1060, 530, 1520, 730), ["PK id (text)", "FK project_id -> projects", "title, description, due_date"], AMBER, AMBER_BG),
        ("evidences", (1060, 790, 1520, 1100), ["PK id (text)", "FK deliverable_id, FK author_id", "title, description, url", "file_name, mime_type, file_data (bytea)", "status, review_note, created_at"], AMBER, AMBER_BG),
        ("evidence_reviews", (1620, 790, 2180, 1020), ["PK id (text)", "FK evidence_id -> evidences", "FK reviewer_id -> users", "status, review_note, created_at"], AMBER, AMBER_BG),
        ("activity", (560, 790, 960, 1050), ["PK id (text)", "FK project_id, FK user_id", "FK task_id (SET NULL)", "kind, message, next_status, created_at"], BLUE, BLUE_BG),
        ("ai_drafts", (560, 1120, 960, 1380), ["PK id (text)", "FK project_id, FK author_id", "kind (story|summary)", "text, prompt, model, created_at"], VIOLET, VIOLET_BG),
        ("app_metadata", (60, 1120, 460, 1260), ["PK key (text)", "Marcadores de semilla (demo-v1, adso-v2)"], MUTED, (238, 240, 246)),
        ("app_settings", (60, 1300, 460, 1450), ["PK key (text)", "value (cifrado AES-256-GCM), updated_at"], MUTED, (238, 240, 246)),
    ]
    for name, xy, cols, acc, hbg in tables:
        box(d, xy, name, cols, accent=acc, header_bg=hbg)

    arrow(d, (260, 370), (260, 420), "1:N", VIOLET)
    arrow(d, (460, 240), (560, 240), "N:M", BLUE)
    arrow(d, (760, 320), (760, 370), "1:N", BLUE)
    arrow(d, (960, 240), (1060, 240), "1:N", TEAL)
    arrow(d, (1520, 260), (1620, 260), "1:N", TEAL)
    arrow(d, (1900, 450), (1900, 510), "1:N", TEAL)
    arrow(d, (1290, 440), (1290, 530), "1:N", AMBER)
    arrow(d, (1290, 730), (1290, 790), "1:N", AMBER)
    arrow(d, (1520, 920), (1620, 920), "1:N", AMBER)
    arrow(d, (1060, 420), (960, 820), "1:N", BLUE)
    arrow(d, (1060, 440), (960, 1160), "1:N", VIOLET)
    img.save(OUT / "02-modelo-er.png")


def draw_uml():
    img = Image.new("RGB", (2120, 1240), BG)
    d = ImageDraw.Draw(img)
    d.text((60, 30), "Forma — Diagrama de Clases del Dominio UML", fill=TEXT, font=F_TITLE)
    d.text((60, 74), "Entidades principales, relaciones de composicion/asociacion y servicios de IA por rol", fill=MUTED, font=F_SUB)

    box(d, (60, 150, 470, 430), "Usuario", ["+ id, nombre, correo, rol", "+ iniciales, color", "---", "+ autenticar()", "+ cambiarRol()"], VIOLET, header_bg=VIOLET_BG)
    box(d, (570, 150, 990, 430), "Equipo", ["+ id, nombre, descripcion, color", "+ miembros[]", "---", "+ asignarIntegrante()", "+ calcularKPIs()"], BLUE, header_bg=BLUE_BG)
    box(d, (1090, 150, 1550, 460), "Proyecto", ["+ id, nombre, ficha, sprint", "+ estado, fechaLimite, progreso%", "---", "+ actualizarEstado()", "+ calcularAvance()"], TEAL, header_bg=TEAL_BG)
    box(d, (1640, 150, 2060, 460), "Tarea", ["+ id, titulo, estado, prioridad", "+ bloqueo, fechaLimite", "---", "+ moverColumna()", "+ agregarComentario()"], TEAL, header_bg=TEAL_BG)

    box(d, (1090, 560, 1550, 840), "Entregable", ["+ id, titulo, descripcion, fecha", "---", "+ registrarEvidencia()"], AMBER, header_bg=AMBER_BG)
    box(d, (1640, 560, 2060, 860), "Evidencia", ["+ id, titulo, archivo/url, estado", "+ fileSize, notaRevision", "---", "+ revisar(estado, nota)", "+ previsualizar()"], AMBER, header_bg=AMBER_BG)
    box(d, (60, 560, 490, 860), "AsistenteIA", ["+ proveedor, modelo, rateLimits", "---", "+ generarHistoria()", "+ generarResumen()", "+ guardarBorrador()"], VIOLET, header_bg=VIOLET_BG)
    box(d, (570, 560, 1000, 860), "ChatbotRol", ["+ rol (Copiloto / Tutor)", "+ historial (max 10 turnos)", "---", "+ responderConContexto()", "+ fallbackLocal()"], BLUE, header_bg=BLUE_BG)
    box(d, (570, 930, 1550, 1160), "SeguridadYRateLimit", ["+ cifrarAES256GCM() / descifrar()", "+ verificarCooldown(Retry-After)", "+ validarMagicBytes()"], MUTED, header_bg=(238, 240, 246))

    arrow(d, (470, 280), (570, 280), "N..M", BLUE)
    arrow(d, (990, 280), (1090, 280), "1..*", TEAL)
    arrow(d, (1550, 280), (1640, 280), "1..*", TEAL)
    arrow(d, (1320, 460), (1320, 560), "1..*", AMBER)
    arrow(d, (1550, 700), (1640, 700), "1..*", AMBER)
    arrow(d, (490, 700), (570, 700), "usa", BLUE)
    arrow(d, (1000, 700), (1090, 380), "consulta", VIOLET)
    img.save(OUT / "03-diagrama-uml.png")


def draw_use_cases():
    img = Image.new("RGB", (1920, 1080), BG)
    d = ImageDraw.Draw(img)
    d.text((60, 30), "Forma — Diagrama de Casos de Uso UML (CU-01 a CU-37)", fill=TEXT, font=F_TITLE)
    d.text((60, 74), "Actores del sistema, limites del alcance y servicios externos", fill=MUTED, font=F_SUB)

    d.rounded_rectangle([380, 140, 1540, 1010], radius=24, fill=CARD, outline=VIOLET, width=3)
    d.text((420, 165), "Plataforma Forma (Proyecto #11 ADSO)", fill=VIOLET, font=F_HEAD)

    box(d, (440, 230, 940, 470), "Autenticacion y Espacio", [
        "CU-01..CU-03: Login, Logout, Sesion",
        "CU-04..CU-06: Dashboard, Sync, Ctrl+K",
        "CU-36: Cambiar Tema Claro / Oscuro",
    ], VIOLET, header_bg=VIOLET_BG)
    box(d, (980, 230, 1480, 470), "Equipos y Proyectos (Admin/Coord)", [
        "CU-07..CU-08: Cuentas y Roles",
        "CU-09..CU-11: Equipos y Miembros",
        "CU-12..CU-16: Proyectos y Actividad",
    ], BLUE, header_bg=BLUE_BG)
    box(d, (440, 510, 940, 750), "Kanban y Entregables", [
        "CU-17..CU-22: Tareas, DnD, Bloqueos",
        "CU-23..CU-25: Entregables, Archivo/URL",
        "CU-26..CU-28: Revision, Preview PDF",
    ], TEAL, header_bg=TEAL_BG)
    box(d, (980, 510, 1480, 750), "Asistente IA y Chatbot", [
        "CU-29..CU-32: HU, Resumen, Borradores",
        "CU-33..CU-34: Config AI Studio, Flash-Lite",
        "CU-35, CU-37: Chatbot Rol, Cooldowns",
    ], AMBER, header_bg=AMBER_BG)
    box(d, (640, 790, 1280, 960), "Controles Transversales", [
        "Rate Limit & Cooldowns (HTTP 429 + Retry-After)",
        "Aislamiento SQL por equipo + Magic Bytes + AES-256-GCM",
    ], MUTED, header_bg=(238, 240, 246))

    box(d, (60, 260, 320, 460), "Actor: Aprendiz", ["Gestiona Kanban,", "sube evidencias,", "usa Tutor IA"], TEAL, header_bg=TEAL_BG)
    box(d, (60, 580, 320, 800), "Actor: Rol Admin", ["Gestiona equipos,", "proyectos, cuentas", "y aprueba entregas"], VIOLET, header_bg=VIOLET_BG)
    box(d, (1600, 430, 1860, 650), "Google AI Studio", ["API Gemini", "Flash-Lite gratuita", "(opcional)"], AMBER, header_bg=AMBER_BG)

    arrow(d, (320, 360), (440, 360), "", TEAL)
    arrow(d, (320, 680), (440, 630), "", VIOLET)
    arrow(d, (1480, 600), (1600, 540), "HTTPS", AMBER)
    img.save(OUT / "04-casos-de-uso.png")


def draw_sequence():
    img = Image.new("RGB", (1920, 960), BG)
    d = ImageDraw.Draw(img)
    d.text((60, 30), "Forma — Diagrama de Secuencia: Evidencias (Magic Bytes/PDF) y Chatbot IA", fill=TEXT, font=F_TITLE)
    d.text((60, 74), "Flujo verificado de validacion, cooldown 429, aislamiento SQL y vista previa segura", fill=MUTED, font=F_SUB)

    actors = [("Usuario / UI", 160), ("Express + RateLimit", 620), ("PostgreSQL / PGlite", 1120), ("Google AI Studio", 1620)]
    for label, x in actors:
        d.rounded_rectangle([x - 130, 140, x + 130, 200], radius=12, fill=VIOLET_BG, outline=VIOLET, width=3)
        d.text((x - 105, 158), label, fill=VIOLET, font=F_HEAD)
        d.line([(x, 200), (x, 890)], fill=BORDER, width=3)

    steps = [
        (260, 160, 620, "1. POST /api/evidences (PDF)", BLUE),
        (320, 620, 1120, "2. Verificar uploadLimiter + Magic Bytes %PDF-", TEAL),
        (380, 1120, 620, "3. Guardar bytea + logActivity (201)", TEAL),
        (450, 160, 620, "4. GET /api/evidences/:id/file?inline=1", BLUE),
        (510, 620, 160, "5. CSP frame-ancestors 'self' + PDF inline (200)", BLUE),
        (600, 160, 620, "6. POST /api/ai/chat (mensaje + proyecto)", VIOLET),
        (660, 620, 1120, "7. Check aiGenerateLimiter (429 si <3s) + SQL ctx", AMBER),
        (730, 620, 1620, "8. Gemini Flash-Lite (<contexto_bd_no_confiable>)", AMBER),
        (790, 1620, 620, "9. Respuesta o Fallback local (200 / 429)", AMBER),
        (850, 620, 160, "10. Render + Cooldown visual en UI", VIOLET),
    ]
    for y, x1, x2, lbl, col in steps:
        arrow(d, (x1, y), (x2, y), "", col)
        tx = min(x1, x2) + 28
        d.rectangle([tx, y - 24, tx + 420, y - 3], fill=BG)
        d.text((tx + 4, y - 22), lbl, fill=TEXT, font=F_SMALL)

    img.save(OUT / "05-secuencia-ia-evidencias.png")


if __name__ == "__main__":
    draw_architecture()
    draw_er()
    draw_uml()
    draw_use_cases()
    draw_sequence()
    print("5 diagramas generados en docs/diagramas/")
