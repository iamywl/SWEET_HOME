#!/usr/bin/env python3
"""
SWEET_HOME 23-Slide Executive PowerPoint Generator
Generates: ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx
Source of truth: APPLICATION_GUIDE.md, P01~P14, ROADMAP.md, COVERAGE_COMPLETENESS_PROOF.md (2026-12-21 verified)
"""
from __future__ import annotations

import os
from pathlib import Path
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls, qn
from pptx.util import Inches, Pt
from lxml import etree

FONT_NAME = "Noto Sans CJK KR"

# Executive Palette
C_NAVY = RGBColor(15, 23, 42)       # #0F172A
C_NAVY_2 = RGBColor(30, 41, 59)     # #1E293B
C_BLUE = RGBColor(29, 78, 216)      # #1D4ED8
C_BLUE_DARK = RGBColor(30, 58, 138) # #1E3A8A
C_BLUE_SOFT = RGBColor(239, 246, 255)  # #EFF6FF
C_BLUE_BORDER = RGBColor(191, 219, 254)
C_INDIGO = RGBColor(67, 56, 202)    # #4338CA
C_BG = RGBColor(248, 250, 252)      # #F8FAFC
C_WHITE = RGBColor(255, 255, 255)
C_BORDER = RGBColor(203, 213, 225)  # #CBD5E1
C_ROW_ALT = RGBColor(241, 245, 249) # #F1F5F9
C_TEXT = RGBColor(15, 23, 42)
C_BODY = RGBColor(30, 41, 59)
C_MUTED = RGBColor(71, 85, 105)
C_LIGHT_TEXT = RGBColor(203, 213, 225)

C_GREEN = RGBColor(4, 120, 87)      # #047857
C_GREEN_BG = RGBColor(236, 253, 245)
C_GREEN_BD = RGBColor(167, 243, 208)

C_AMBER = RGBColor(180, 83, 9)      # #B45309
C_AMBER_BG = RGBColor(255, 251, 235)
C_AMBER_BD = RGBColor(253, 230, 138)

C_RED = RGBColor(185, 28, 28)       # #B91C1C
C_RED_BG = RGBColor(254, 242, 242)
C_RED_BD = RGBColor(254, 202, 202)

C_SLATE_BG = RGBColor(226, 232, 240)

TOTAL_SLIDES = 23


def set_run_font(run, size_pt: float, bold: bool = False, color: RGBColor = C_BODY, font_name: str = FONT_NAME):
    """Set font properties including East Asian (<a:ea>) XML tag so Korean renders crisply everywhere."""
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = color
    rPr = run._r.get_or_add_rPr()
    for tag in ("a:latin", "a:ea", "a:cs"):
        el = rPr.find(qn(tag))
        if el is None:
            el = parse_xml(f'<{tag} {nsdecls("a")} typeface="{font_name}"/>')
            rPr.append(el)
        else:
            el.set("typeface", font_name)


def set_slide_bg(slide, color: RGBColor):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill: RGBColor | None = None, border: RGBColor | None = None,
             border_pt: float = 0.75, rounded: bool = False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded and len(shp.adjustments) > 0:
        shp.adjustments[0] = 0.06
    if fill is not None:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
    else:
        shp.fill.background()
    if border is not None:
        shp.line.color.rgb = border
        shp.line.width = Pt(border_pt)
    else:
        shp.line.fill.background()
    return shp


def add_textbox(slide, x, y, w, h, text: str = "", size_pt: float = 11, bold: bool = False,
                color: RGBColor = C_BODY, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP,
                line_spacing: float = 1.15, hyperlink_url: str | None = None):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    if text:
        lines = text.split("\n")
        for idx, line in enumerate(lines):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.alignment = align
            p.line_spacing = line_spacing
            r = p.add_run()
            r.text = line
            if hyperlink_url:
                r.hyperlink.address = hyperlink_url
            set_run_font(r, size_pt, bold, color)
    return tb


def add_linked_footer_bar(slide, x, y, w, h, segments: list[tuple[str, str | None, RGBColor]],
                          size_pt: float = 9.0):
    """Render a single-line text bar with mixed plain and clickable OOXML hyperlink runs."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.LEFT
    for text, url, col in segments:
        r = p.add_run()
        r.text = text
        if url:
            r.hyperlink.address = url
        set_run_font(r, size_pt, bool(url), col)
    return tb


def add_rich_bullets(slide, x, y, w, h, items: list[tuple[str, str]], size_pt: float = 10.2,
                     bullet: str = "• ", lead_color: RGBColor = C_NAVY, body_color: RGBColor = C_BODY,
                     space_after_pt: float = 4, line_spacing: float = 1.16):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.03)
    tf.margin_right = Inches(0.03)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    for idx, (lead, body) in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after_pt)
        p.line_spacing = line_spacing
        if bullet:
            rb = p.add_run()
            rb.text = bullet
            set_run_font(rb, size_pt, True, C_BLUE)
        if lead:
            rl = p.add_run()
            rl.text = lead
            set_run_font(rl, size_pt, True, lead_color)
        if body:
            rt = p.add_run()
            rt.text = body
            set_run_font(rt, size_pt, False, body_color)
    return tb


def add_badge(slide, x, y, w, h, text: str, bg: RGBColor, fg: RGBColor, border: RGBColor | None = None,
              size_pt: float = 9.0):
    shp = add_rect(slide, x, y, w, h, fill=bg, border=border, border_pt=0.75, rounded=True)
    if len(shp.adjustments) > 0:
        shp.adjustments[0] = 0.35
    tf = shp.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    set_run_font(r, size_pt, True, fg)
    return shp


def add_card(slide, x, y, w, h, title: str | None = None, fill: RGBColor = C_WHITE,
             border: RGBColor = C_BORDER, accent_top: RGBColor | None = None,
             title_color: RGBColor = C_NAVY, title_size: float = 11.5):
    add_rect(slide, x, y, w, h, fill=fill, border=border, border_pt=0.85, rounded=True)
    if accent_top is not None:
        add_rect(slide, x + 0.03, y + 0.02, w - 0.06, 0.06, fill=accent_top, border=None, rounded=False)
    if title:
        top_offset = 0.12 if accent_top is not None else 0.09
        add_textbox(slide, x + 0.14, y + top_offset, w - 0.28, 0.30, title,
                    size_pt=title_size, bold=True, color=title_color)


def add_header_footer(slide, slide_num: int, section_tag: str, title: str, subtitle: str, source_text: str):
    set_slide_bg(slide, C_BG)
    # Top Navy Banner
    add_rect(slide, 0, 0, 13.333, 0.86, fill=C_NAVY)
    add_rect(slide, 0, 0.86, 13.333, 0.04, fill=C_BLUE)
    # Title & Subtitle
    add_textbox(slide, 0.42, 0.08, 10.3, 0.42, title, size_pt=18.5, bold=True, color=C_WHITE)
    add_textbox(slide, 0.42, 0.50, 10.6, 0.30, subtitle, size_pt=9.8, bold=False, color=C_LIGHT_TEXT)
    # Section Tag Pill on top right
    add_badge(slide, 11.05, 0.22, 1.88, 0.36, section_tag, bg=C_BLUE_DARK, fg=C_WHITE,
              border=RGBColor(96, 165, 250), size_pt=9.0)
    # Footer Line & Text
    add_rect(slide, 0.42, 7.10, 12.49, 0.015, fill=C_BORDER)
    add_textbox(slide, 0.42, 7.14, 9.95, 0.28, source_text, size_pt=8.1, bold=False, color=C_MUTED)
    add_textbox(slide, 10.45, 7.14, 2.46, 0.28, f"SWEET_HOME 2026·2027  |  {slide_num} / {TOTAL_SLIDES}",
                size_pt=8.4, bold=True, color=C_NAVY, align=PP_ALIGN.RIGHT)


def set_cell_border(cell, border_color="CBD5E1", border_width="6350"):
    tcPr = cell._tc.get_or_add_tcPr()
    for edge in ("lnL", "lnR", "lnT", "lnB"):
        el = tcPr.find(qn(f"a:{edge}"))
        if el is not None:
            tcPr.remove(el)
        ln = parse_xml(
            f'<a:{edge} {nsdecls("a")} w="{border_width}" cap="flat" cmpd="sng" algn="ctr">'
            f'<a:solidFill><a:srgbClr val="{border_color}"/></a:solidFill>'
            f'</a:{edge}>'
        )
        tcPr.append(ln)


def add_styled_table(slide, x, y, w, h, headers: list[str], rows: list[list[str]],
                     col_widths: list[float], header_size: float = 9.2, body_size: float = 8.6,
                     col_aligns: list | None = None, cell_highlights: dict[tuple[int, int], tuple[RGBColor, RGBColor, bool]] | None = None,
                     row_heights: list[float] | None = None):
    n_rows = len(rows) + 1
    n_cols = len(headers)
    shape = slide.shapes.add_table(n_rows, n_cols, Inches(x), Inches(y), Inches(w), Inches(h))
    table = shape.table
    for ci, cw in enumerate(col_widths):
        table.columns[ci].width = Inches(cw)
    if row_heights:
        for ri, rh in enumerate(row_heights):
            table.rows[ri].height = Inches(rh)

    # Header row
    for ci, htext in enumerate(headers):
        cell = table.cell(0, ci)
        cell.fill.solid()
        cell.fill.fore_color.rgb = C_NAVY
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        cell.margin_left = Inches(0.06)
        cell.margin_right = Inches(0.06)
        cell.margin_top = Inches(0.03)
        cell.margin_bottom = Inches(0.03)
        set_cell_border(cell, "334155", "6350")
        tf = cell.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.alignment = col_aligns[ci] if col_aligns else PP_ALIGN.CENTER
        r = p.add_run()
        r.text = htext
        set_run_font(r, header_size, True, C_WHITE)

    # Body rows
    highlights = cell_highlights or {}
    for ri, row in enumerate(rows):
        bg_default = C_WHITE if ri % 2 == 0 else C_ROW_ALT
        for ci, val in enumerate(row):
            cell = table.cell(ri + 1, ci)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_left = Inches(0.06)
            cell.margin_right = Inches(0.06)
            cell.margin_top = Inches(0.025)
            cell.margin_bottom = Inches(0.025)
            set_cell_border(cell, "CBD5E1", "5080")
            if (ri, ci) in highlights:
                bg, fg, is_bold = highlights[(ri, ci)]
            else:
                bg, fg, is_bold = bg_default, C_BODY, (ci == 0)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            tf = cell.text_frame
            tf.word_wrap = True
            lines = str(val).split("\n")
            for li, line in enumerate(lines):
                p = tf.paragraphs[0] if li == 0 else tf.add_paragraph()
                p.alignment = col_aligns[ci] if col_aligns else PP_ALIGN.LEFT
                p.line_spacing = 1.08
                r = p.add_run()
                r.text = line
                set_run_font(r, body_size, is_bold and li == 0, fg)
    return shape


def set_notes(slide, text: str):
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = text


def draw_hbar_chart(slide, x, y, w, h, items: list[tuple[str, float, str, RGBColor]],
                    max_val: float, label_w: float = 2.45, val_w: float = 1.15,
                    font_pt: float = 8.8):
    """Draw a crisp vector horizontal bar chart using native rectangles (perfect CJK rendering)."""
    n = len(items)
    if n == 0:
        return
    row_h = h / n
    bar_h = min(0.28, row_h * 0.56)
    track_w = max(0.5, w - label_w - val_w - 0.16)
    for idx, (label, val, val_str, color) in enumerate(items):
        ry = y + idx * row_h
        # Label
        add_textbox(slide, x, ry + (row_h - 0.26) / 2, label_w, 0.28, label,
                    size_pt=font_pt, bold=True, color=C_BODY, align=PP_ALIGN.RIGHT, valign=MSO_ANCHOR.MIDDLE)
        # Track background
        bx = x + label_w + 0.08
        by = ry + (row_h - bar_h) / 2
        add_rect(slide, bx, by, track_w, bar_h, fill=C_ROW_ALT, border=C_BORDER, border_pt=0.4, rounded=True)
        # Filled bar
        bw = max(0.08, track_w * min(1.0, val / max_val))
        add_rect(slide, bx, by, bw, bar_h, fill=color, border=None, rounded=True)
        # Value label
        add_textbox(slide, bx + track_w + 0.06, ry + (row_h - 0.26) / 2, val_w, 0.28, val_str,
                    size_pt=font_pt, bold=True, color=color, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.MIDDLE)


def grade_hl(grade_str: str) -> tuple[RGBColor, RGBColor, bool]:
    g = grade_str.strip()
    if g.startswith("S"):
        return (C_GREEN_BG, C_GREEN, True)
    if g.startswith("A"):
        return (C_BLUE_SOFT, C_BLUE, True)
    if g.startswith("B"):
        return (C_AMBER_BG, C_AMBER, True)
    if g.startswith("X"):
        return (C_RED_BG, C_RED, True)
    return (C_WHITE, C_BODY, False)


def set_theme_hyperlink_colors(prs, hex_color: str = "93C5FD"):
    """Set presentation theme a:hlink & a:folHlink colors for high contrast on dark navy backgrounds."""
    for rel in prs.slide_master.part.rels.values():
        if "theme" in rel.reltype:
            theme_part = rel.target_part
            root = etree.fromstring(theme_part.blob)
            for tag in ("a:hlink", "a:folHlink"):
                el = root.find(f".//{qn(tag)}")
                if el is not None:
                    clr = el.find(qn("a:srgbClr"))
                    if clr is not None:
                        clr.set("val", hex_color)
            theme_part._blob = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


def build_presentation(output_path: Path):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    set_theme_hyperlink_colors(prs, "93C5FD")
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 1: COVER
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_slide_bg(s1, C_NAVY)
    # Left decorative accent bars
    add_rect(s1, 0, 0, 0.24, 7.5, fill=C_BLUE)
    add_rect(s1, 0.24, 0, 0.06, 7.5, fill=RGBColor(96, 165, 250))
    # Subtle geometric right accent card
    add_rect(s1, 8.95, 0.55, 3.92, 4.35, fill=C_NAVY_2, border=RGBColor(51, 65, 85), border_pt=1.0, rounded=True)
    add_badge(s1, 0.72, 0.65, 3.85, 0.38, "SWEET_HOME  ·  2026-12-21 최종 검증판",
              bg=C_BLUE_DARK, fg=C_WHITE, border=RGBColor(96, 165, 250), size_pt=10.0)

    add_textbox(s1, 0.72, 1.25, 7.95, 1.85,
                "2026·2027 서울 청년 주거·금융·절세\n& 25개 구 · 57개 실제 단지 전세·월세\nAI 자율 임장 & 실전 신청 종합 브리핑",
                size_pt=28.0, bold=True, color=C_WHITE, line_spacing=1.18)

    add_textbox(s1, 0.72, 3.35, 7.90, 0.85,
                "1997년생(만 29→30세) · 미혼 무주택 1인가구 · 중소기업 신규 입사 · 연봉 4,500만 원\n"
                "서울 여의도(YBD) × 선릉(GBD) 0·1환승 전수 교통망 & 3대 공공주택 완전해부 전략서",
                size_pt=12.2, bold=False, color=C_LIGHT_TEXT, line_spacing=1.35)

    # Right Profile & Verification Summary Card
    add_textbox(s1, 9.20, 0.78, 3.45, 0.35, "■ 분석 기준 프로필 (확정 스펙)", size_pt=12.0, bold=True, color=RGBColor(147, 197, 253))
    prof_rows = [
        ("세전 / 과세 급여", "연 4,500만 / 과세 4,260만 (월 355만)"),
        ("2026 4대보험", "월 344,950원 (연 4,139,400원)"),
        ("월 실수령 기준", "RIR 보수 330만 (실질 337~339만)"),
        ("주요 정책대출", "버팀목 2.60% · 서울이자 2.47% · #03 1.3%"),
        ("2026 핵심 정정", "무이자 25.7.1 종료 · 안심차량 4,542만↓ 허용"),
        ("검증 품질 게이트", "14대 페르소나 · 6인 검토+감사 · 98~99점"),
    ]
    py = 1.26
    for k, v in prof_rows:
        add_textbox(s1, 9.20, py, 3.45, 0.22, k, size_pt=8.8, bold=True, color=RGBColor(148, 163, 184))
        add_textbox(s1, 9.20, py + 0.20, 3.45, 0.26, v, size_pt=9.8, bold=True, color=C_WHITE)
        py += 0.56

    # Bottom 4 KPI Proof Tiles
    cover_kpis = [
        ("111개 전수 정책", "5대 계층 × 6대 수단 30셀\n적격 69/69 (100.00%) 증명", RGBColor(59, 130, 246)),
        ("25개 구 · 57개 실제 단지", "CX 21 + L7 18 + SL 18 (S15·A25·B14·X3)\n전세·월세 1원 단위 Decimal 검산", RGBColor(16, 185, 129)),
        ("보증사고 0% 방어", "도림·코브·잠실센트럴 X 3곳 격리\nHUG 126%/90%/60%·특약 5종", RGBColor(245, 158, 11)),
        ("마크다운 신청 매뉴얼", "APPLICATION_GUIDE · P01~P14\n23장 PPTX & 70개 자동 검산 테스트", RGBColor(139, 92, 246)),
    ]
    kx = 0.72
    for title_k, desc_k, accent_c in cover_kpis:
        add_rect(s1, kx, 5.25, 2.86, 1.52, fill=C_NAVY_2, border=RGBColor(51, 65, 85), border_pt=1.0, rounded=True)
        add_rect(s1, kx + 0.04, 5.27, 2.78, 0.06, fill=accent_c)
        add_textbox(s1, kx + 0.16, 5.42, 2.55, 0.34, title_k, size_pt=12.0, bold=True, color=C_WHITE)
        add_textbox(s1, kx + 0.16, 5.82, 2.55, 0.80, desc_k, size_pt=9.4, bold=False, color=C_LIGHT_TEXT, line_spacing=1.28)
        kx += 3.05

    add_linked_footer_bar(
        s1, 0.72, 6.96, 12.15, 0.34,
        [
            ("GitHub 아카이브: ", None, RGBColor(148, 163, 184)),
            ("https://github.com/iamywl/SWEET_HOME", "https://github.com/iamywl/SWEET_HOME", RGBColor(147, 197, 253)),
            ("   |   신청 매뉴얼: ", None, RGBColor(148, 163, 184)),
            ("APPLICATION_GUIDE.md", "https://github.com/iamywl/SWEET_HOME/blob/main/APPLICATION_GUIDE.md", RGBColor(147, 197, 253)),
            ("   |   14대 페르소나: ", None, RGBColor(148, 163, 184)),
            ("personas/README.md", "https://github.com/iamywl/SWEET_HOME/blob/main/personas/README.md", RGBColor(147, 197, 253)),
        ],
        size_pt=8.9,
    )

    set_notes(s1,
              "표지 슬라이드. 본 브리핑은 2026-12-21 기준 14대 페르소나(P01~P14), APPLICATION_GUIDE.md, 111건 정책 100% 커버리지 증명서, "
              "서울 25개 전 자치구 및 57개 실제 단지(CX 21 + L7 18 + SL 18) 전세·월세 실사 결과를 23장으로 집약한 최종 전략서입니다.\n"
              "공식 출처: https://github.com/iamywl/SWEET_HOME | https://nhuf.molit.go.kr | https://housing.seoul.go.kr | https://soco.seoul.go.kr/youth/main/main.do")

    # =========================================================================
    # SLIDE 2: EXECUTIVE SUMMARY
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    add_header_footer(s2, 2, "01 · 핵심 결론",
                      "Executive Summary: 3대 핵심 의사결정 & 종잣돈별 최종 추천 픽",
                      "당첨 불확실성이 큰 [청약 대기형]과 즉시 계약 가능한 [자력 즉시입주형]을 분리해 실행 리스크를 제거합니다.",
                      "근거: ROADMAP.md · P11 제1장 (python3 Decimal 1원 검산 · 공용관리비 기준, 개별 공과금 월 7~12만·부대현금 100~200만 별도)")

    # Top 3 Decision Cards
    decisions = [
        ("결정 ① 입사일 2026.12.31 전 vs 후",
         C_BLUE,
         [("최우선 목표: ", "가능하면 2026.12.31 이전 입사(근로계약·근무개시·4대보험 취득) 확보"),
          ("이유: ", "중기 소득세 90% 감면(연 200만·5년)은 현행법상 26.12.31 취업분 확정 (2029 연장안은 26.12.2 통과·공포 조문 확인)"),
          ("추가 이점: ", "2026 소득 확보로 청년미래적금 3차('전년도 소득') 유리")]),
        ("결정 ② 청약 대기형 vs 자력 즉입주형",
         C_GREEN,
         [("현실 직시: ", "SH 공공임대 경쟁률 40~140:1 → 당첨 전제 계획 불가"),
          ("기본 전략: ", "자력 즉입주(당산 CX-01·가양 CX-12) 또는 P7 단기브릿지 거주 + SH 공공 매 회차 병행 청약"),
          ("병목 해결: ", "입사 후 2.5~3개월 대출 공백기 → 계약 전 Step 0 은행 가심사")]),
        ("결정 ③ 절대 금지 3대 정책 함정",
         C_RED,
         [("[종료] 25.7.1 무이자 종료: ", "청년안심 보증금 0% 무이자 지원은 2025.7.1 신규 신청 공식 종료 (기존 연장만 유지)"),
          ("[보존] 생애 1회 카드 보호: ", "서울시 이자지원(생애 1회·공공 이사 시 중단)을 단기 브릿지에 절대 소진 금지"),
          ("[차단] 민간 사고 단지 회피: ", "도림브라보(CX-06)·사당 코브(CX-09)·잠실 센트럴파크(SL-03) 민간임대분(X) 100% 계약 금지")]),
    ]
    dx = 0.42
    for d_title, d_accent, d_items in decisions:
        add_card(s2, dx, 1.02, 4.02, 2.38, title=d_title, accent_top=d_accent, title_color=d_accent, title_size=11.0)
        add_rich_bullets(s2, dx + 0.12, 1.46, 3.78, 1.85, d_items, size_pt=9.2, space_after_pt=4.5, line_spacing=1.15)
        dx += 4.23

    # Bottom Summary Table: Seed Money 10M / 30M / 50M
    add_textbox(s2, 0.42, 3.52, 12.49, 0.30,
                "■ 종잣돈 구간별 최종 추천 매트릭스 (청약 대기형 vs 자력 즉시입주형 · RIR 분모 330만 원 기준)",
                size_pt=11.2, bold=True, color=C_NAVY)

    t2_headers = ["종잣돈", "트랙 구분", "추천 실제 단지 (ID)", "최적 금융 구조 · 초기 자본", "월 실질주거비 (RIR)", "핵심 선정 사유 & 실행 단서"]
    t2_rows = [
        ["1,000만", "청약 1픽 (40~140:1)", "CX-04 영등포구청역 포레나당산 (SH 공공 17㎡)", "버팀목 80%(3,780만·2.60%) / 자본 945만", "367,435원 (11.1%)", "여의도 5분·선릉 2호선 무환승 · SH 보증리스크 0원"],
        ["1,000만", "자력 즉입주 브릿지", "CX-12 동양트레벨스카이 (가양 1번·500/55만)", "무대출 현금 500만 (부대 포함 총 약 631만)", "621,527원 (18.8%)", "생애 1회 서울이자 보존 · 2027 월세지원 42.2만 연계"],
        ["3,000만", "자력 즉입주 1픽", "CX-01 당산역 효성해링턴 (23㎡ · 전세 1.9억)", "서울이자 90%(1.71억·2.47%) / 자본 1,900만", "471,535원 (14.3%)", "당산 11번 1~2분·734실 · KB 2.11억↑·하나은행 가심사"],
        ["3,000만", "초저비용 즉입주", "CX-12 동양트레벨스카이 (가양 · 전세 9,000만)", "버팀목 80%(7,200만·2.60%) / 자본 1,800만", "242,488원 (7.3%)", "21개 단지 최저 RIR 7.3% · 2003 지역난방·KB 90% 엄수"],
        ["5,000만", "자력 안정 정석 1픽", "CX-01 효성해링턴(1.9억) / CX-02 데시앙(2.0억)", "버팀목 1.5억(국토부 고시 2.60%) / 4천·5천만", "443,100 / 478,100원", "역삼 일반월세(113.7만) 대비 월 69.3만·2년 1,664만 절감"],
        ["5,000만", "신축 특공 · 공공", "CX-11 등촌 아르체움 / CX-14 왕십리 청아진", "자본 50% + 소액 버팀목 50% (생애 1회 보존)", "598,355 / 632,216원", "2025·2026 초신축 · 구 무이자 종료 대체 최적 조합"],
    ]
    t2_hl = {
        (0, 4): (C_GREEN_BG, C_GREEN, True),
        (2, 4): (C_BLUE_SOFT, C_BLUE, True),
        (3, 4): (C_GREEN_BG, C_GREEN, True),
        (4, 4): (C_GREEN_BG, C_GREEN, True),
    }
    add_styled_table(s2, 0.42, 3.86, 12.49, 3.12, t2_headers, t2_rows,
                     col_widths=[0.95, 1.55, 3.05, 2.75, 1.55, 2.64],
                     header_size=9.0, body_size=8.4,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT],
                     cell_highlights=t2_hl)

    set_notes(s2,
              "Executive Summary. 모든 수치는 P11 제1장·제4장 python3 Decimal 1원 단위 검산 결과와 100% 일치합니다.\n"
              "중요 공지: 서울시 청년안심주택 보증금 무이자 지원(0%)은 soco.seoul.go.kr boardId=6253 (2025.06.20 공지)에 따라 2025.7.1 신규 신청이 종료되었습니다.\n"
              "출처: https://soco.seoul.go.kr/youth/bbs/BMSR00013/view.do?boardId=6253&menuNo=400018")

    # =========================================================================
    # SLIDE 3: PAYROLL, TAX & 10 ELIGIBILITY CUTOFFS
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    add_header_footer(s3, 3, "02 · 급여·자격 보정",
                      "내 급여·세무 정밀 보정 & 10대 주거지원 자격 커트라인 판정",
                      "비과세 식대 월 20만 원 분리 여부가 건강보험 보수월액(355만)과 10대 주거지원 통과선을 결정합니다.",
                      "근거: web/engine.js · P05/P09/P11 · 국세청·국민건강보험공단·주택도시기금 2026 확정 및 2027 적용 기준")

    # Left Card: Payroll & Tax Waterfall
    add_card(s3, 0.42, 1.02, 4.18, 5.95, title="■ 연봉 4,500만 원 정밀 급여·세무 보정", accent_top=C_BLUE, title_size=11.2)
    pay_rows = [
        ["계약 연봉 (세전 월급)", "4,500만 (월 375만)"],
        ["비과세 식대 분리 (연 240만)", "-200,000원 / 월"],
        ["과세 보수월액 (연 과세급여)", "355만 (연 4,260만)"],
        ["2026 국민연금 (4.75%)", "168,620원 / 월"],
        ["2026 건강보험 (3.595%)", "127,620원 / 월"],
        ["2026 장기요양 (건보×13.14%)", "16,760원 / 월"],
        ["2026 고용보험 (0.90%)", "31,950원 / 월"],
        ["2026 4대보험 월 합계", "344,950원 (연 413.9만)"],
        ["중기 90% 감면 월 실수령", "실질 337~339만*"],
    ]
    pay_hl = {
        (2, 1): (C_BLUE_SOFT, C_BLUE, True),
        (7, 1): (C_ROW_ALT, C_NAVY, True),
        (8, 1): (C_GREEN_BG, C_GREEN, True),
    }
    add_styled_table(s3, 0.56, 1.48, 3.90, 3.45, ["보정 항목 (10원 절사)", "2026 확정 금액"],
                     pay_rows, col_widths=[2.20, 1.70], header_size=8.8, body_size=8.3,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.RIGHT], cell_highlights=pay_hl)

    # 2027 Changes Mini Box inside Left Card
    add_rect(s3, 0.56, 5.08, 3.90, 1.72, fill=C_AMBER_BG, border=C_AMBER_BD, border_pt=0.8, rounded=True)
    add_textbox(s3, 0.68, 5.15, 3.66, 0.28, "▶ 2027년 핵심 변경 포인트 (사전 반영)", size_pt=9.6, bold=True, color=C_AMBER)
    add_rich_bullets(s3, 0.68, 5.44, 3.66, 1.32, [
        ("4대보험 인상: ", "국민연금 5.0%(177,500원)·장기요양 13.90%(17,730원) → 월 +9,850원"),
        ("월세공제 확대: ", "연 한도 1,000만 → 1,400만(27.1.1~) · 청년 8천만↓ 17% 특례"),
        ("RIR 분모 안내: ", "*본 보고서 RIR은 330만(감면)/318만(미적용) 보수 적용"),
    ], size_pt=8.3, space_after_pt=3.0, line_spacing=1.12)

    # Right Card: 10 Major Housing Programs Cutoff Table
    add_card(s3, 4.78, 1.02, 8.13, 5.95, title="■ 2026·2027 10대 주거지원 자격 · 여유마진 판정표 (과세 월 355만 · 8그룹 통합)",
             accent_top=C_GREEN, title_size=10.8)
    el_headers = ["프로그램", "판정", "2026 법정 기준선 (1인가구)", "내 여유마진 · 실무 주의점"]
    el_rows = [
        ["① 청년전용 버팀목 (+중기우대)", "통과", "연 5,000만 · 순자산 3.45억 · 보증 3억↓", "여유 +740만 · 연 2.60%(4년) · 재직 1년↓ 2천만 제한 사전확인"],
        ["② 서울시 청년 임차보증금 이자지원", "통과", "미혼 연 5,000만(26.6 완화) · 3억/월 90↓", "최대 2억(90%)·추정 2.47% · 생애 1회·하나은행 소득차등 심사"],
        ["③ SH 서울주택도시개발공사 공공 120%", "통과", "120% 월 4,576,036원 · 자산 2.51억(일자리 3.45억) · 차량 4,542만↓(안심 23.6 완화)", "월 +102.6만 여유 · 행복·안심·매입 3순위(경쟁률 40~140:1)"],
        ["④ 공공 100% 엄격 (전세임대·특공1순위)", "경계", "100% 월 3,813,363원 · 자산 2.51억 · 차량 4,542만↓(주차 협소·유료 확인)", "월 +26.3만 경계 (상여 시 2순위 이동 · 구 무이자 25.7.1 종료)"],
        ["⑤ 서울시 월세 · 중개/이사비 40만", "조건부", "중위 150% 월 3,846,357원 · 월세 2026: 소득금액증명원·환산율 4.5% 합계 90만↓(재산 1.3억·차 2,500만↓)", "월세 4구간 추첨(입주 0~2개월 예외) · 이사비: 거래 2억↓(재산무관)"],
        ["⑥ 국토부 청년월세 지원 (상시화)", "소거", "현행 중위 60% 월 1,538,543원", "월 201만 초과 원천 소거 (27 예산안 중위 100% 273.6만도 초과)"],
        ["⑦ HUG 60% 할인 + 서울시 40만 환급", "통과", "무주택 연 5,000만↓ · 보증 3억↓ · 40만 환급: 만 19~39세(동일구 2년 제한)", "전세 2.3억↓ 반환보증료 실부담 0원 (등록임대·민간안심 제외)"],
        ["⑧ 드림청약 & 중기 풀패키지 (9·10)", "통과", "드림 연 7,000만↓(26.10 상향·비과세는 총급여 3,600만↓ 한정) · 중기 만 34↓", "월 25만(세후 3.807%·공제 120만) + 소득세 90% + 우대저축(3/5년·4은행)"],
    ]
    el_hl = {}
    for idx, row in enumerate(el_rows):
        st = row[1]
        if st == "통과":
            el_hl[(idx, 1)] = (C_GREEN_BG, C_GREEN, True)
        elif st in ("경계", "조건부"):
            el_hl[(idx, 1)] = (C_AMBER_BG, C_AMBER, True)
        else:
            el_hl[(idx, 1)] = (C_RED_BG, C_RED, True)

    add_styled_table(s3, 4.92, 1.48, 7.85, 5.32, el_headers, el_rows,
                     col_widths=[2.06, 0.58, 2.58, 2.63], header_size=8.6, body_size=7.7,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT],
                     cell_highlights=el_hl)

    set_notes(s3,
              "급여·4대보험·세법·10대 자격 판정 정밀 보정. web/engine.js 70개 단위테스트와 1원 오차 없이 일치합니다.\n"
              "출처: https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020301.jsp | https://housing.seoul.go.kr/site/main/home | https://www.nhis.or.kr")

    # =========================================================================
    # SLIDE 4: 111 POLICY 100% COVERAGE COMPLETENESS PROOF
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    add_header_footer(s4, 4, "03 · 100% 커버리지 증명",
                      "대한민국 111개 청년 정책 100% 커버리지 방법론 증명",
                      "단순 키워드 검색의 한계를 넘어 법치행정 30셀 완전 분할 × 2단계 적대적 포획-재포획(Capture-Recapture)으로 폐쇄했습니다.",
                      "근거: COVERAGE_COMPLETENESS_PROOF.md (신빙성 57 → 99/100) · 로컬 web/ 오프라인 검산 엔진 탭 6 (111건 필터 원장)")

    # Top Left: 5x6 Matrix Summary
    add_card(s4, 0.42, 1.02, 6.95, 3.65, title="■ 5대 법정 발행 계층(L1~L5) × 6대 정책 수단(I1~I6) = 30셀 완전 분할 (111건)",
             accent_top=C_BLUE, title_size=10.5)
    m4_headers = ["발행 계층", "I1 공급", "I2 융자", "I3 보증", "I4 현금", "I5 조세", "I6 안전", "합계 (S/Δ/E)"]
    m4_rows = [
        ["L1 중앙부처·기금·3대세법", "4", "20", "1", "10", "12", "1", "48 (13/11/24)"],
        ["L2 공기업·보증 (SH·LH·HUG·HF·서민)", "14", "3", "4", "0*", "0*", "0*", "21 (8/7/6)"],
        ["L3 서울특별시", "3", "2", "1", "9", "0*", "2", "17 (6/5/6)"],
        ["L4 8대 통근권 자치구", "1", "3", "0*", "4", "0*", "9", "17 (0/15/2)"],
        ["L5 근로자·중기·장학기관", "0*", "2", "0*", "5", "1", "0*", "8 (1/3/4)"],
        ["수단별 총합계 (111건)", "22", "30", "6", "28", "13", "12", "111 (28/41/42)"],
    ]
    m4_hl = {(5, c): (C_BLUE_SOFT, C_NAVY, True) for c in range(8)}
    for r_i in range(5):
        for c_i in range(1, 7):
            if m4_rows[r_i][c_i] == "0*":
                m4_hl[(r_i, c_i)] = (C_ROW_ALT, C_MUTED, False)
    add_styled_table(s4, 0.56, 1.48, 6.67, 2.72, m4_headers, m4_rows,
                     col_widths=[1.87, 0.56, 0.56, 0.56, 0.56, 0.56, 0.56, 1.44],
                     header_size=8.4, body_size=8.1,
                     col_aligns=[PP_ALIGN.LEFT] + [PP_ALIGN.CENTER]*6 + [PP_ALIGN.RIGHT],
                     cell_highlights=m4_hl)
    add_textbox(s4, 0.56, 4.28, 6.67, 0.30,
                "*0* (구조적 공셀 9개): 헌법 §59 조세법률주의(L2~L4×I5)·기관 직무상 권한 부재  |  적격 69([S]28+[Δ]41)·소거 [E]42",
                size_pt=7.8, bold=False, color=C_MUTED)

    # Bottom Left: 2-Pass Capture-Recapture Recall Progression
    add_card(s4, 0.42, 4.82, 6.95, 2.15, title="■ 2단계 포획-재포획(Capture-Recapture) 적격 재현율 폐쇄 추이 (분모 = 69건)",
             accent_top=C_GREEN, title_size=10.5)
    recall_bars = [
        ("초기 P1~P9 수록 (28/69)", 40.58, "40.6%", C_MUTED),
        ("기존 저장소 전체 (36/69)", 52.17, "52.2%", C_AMBER),
        ("1차 전수 감사 (92건 중 58/69)", 84.06, "84.1%", C_BLUE),
        ("2차 6인 재포획 (+11 적격 → 69/69)", 100.0, "100.0%", C_GREEN),
    ]
    draw_hbar_chart(s4, 0.54, 5.26, 6.70, 1.56, recall_bars, max_val=100.0, label_w=2.85, val_w=0.80, font_pt=8.8)

    # Right Top: Tier 1 Immediate 8 Policies Captured (EXACT POLICY_UNIVERSE_LEDGER Tier 1 IDs)
    add_card(s4, 7.55, 1.02, 5.36, 3.82, title="★ 원장 Tier 1 즉시 실행 8대 핵심 혜택 (신규·보강 포획)",
             accent_top=C_INDIGO, title_size=10.8)
    tier1_items = [
        ("#34 국토부 K-패스 (모두의 카드): ", "청년 30% 환급 vs 일반형 월 5.5만 정액 자동최적"),
        ("#43 주택청약저축 소득공제: ", "연 납입 300만 한도의 40%(최대 120만 소득공제 · §87②)"),
        ("#45 서민형 ISA 비과세 특례: ", "총급여 5천↓ 비과세 400만(일반 2배)·초과 9.9% 분리과세"),
        ("#50 HF 청년 특례전세보증: ", "만 39세↓·연 7천↓·2억(90%)·연 0.02% (반환보증 별도)"),
        ("#51 HF 전세지킴보증: ", "HF 대출 연계 반환보증 · LTV 0.04~0.18%(40만 환급)"),
        ("#80 안심계약·전월세 종합지원: ", "25개 구 주거안심매니저 무료 동행 & 전세가격 상담센터"),
        ("#81 서울시 서울영테크: ", "서울 만 19~39세 소득무관 무료 1:1 재무설계·금융교육"),
        ("#109 학자금대출 ICL (연 1.7%): ", "기준소득 3,037만 · 26.12 입사자는 2028.7 공제(6월 선납)"),
    ]
    add_rich_bullets(s4, 7.68, 1.48, 5.12, 3.25, tier1_items, size_pt=8.7, space_after_pt=3.6, line_spacing=1.14)

    # Right Bottom: 3 Honest Residual Boundaries
    add_card(s4, 7.55, 4.98, 5.36, 1.99, title="■ 정직한 3대 잔여 경계 (ε1 ~ ε3) 폐쇄 프로토콜",
             accent_top=C_AMBER, title_size=10.5)
    add_rich_bullets(s4, 7.68, 5.42, 5.12, 1.48, [
        ("ε1 사내 비공개 복지: ", "회사 사택·저리대여·복지기금·식대 분리 → 입사 첫 주/3개월 2단계 HR 6문항"),
        ("ε2 기준일 이후 신설: ", "26.12.20 이후 시행령·2027 본예산·공고 → SH·LH·청약홈·카톡 Push 구독"),
        ("ε3 민간금융 한시 특판: ", "시중·인터넷은행 가산금리 할인·보증료 대납·카드 제휴 → D-45 3사 가심사 비교"),
    ], size_pt=8.5, space_after_pt=3.8, line_spacing=1.14)

    set_notes(s4,
              "대한민국 청년 정책 100% 커버리지 증명. 헌법상 예산법률주의·조세법률주의·지방자치 조례주의에 의해 모든 공적 지원은 5대 발행 계층 × 6대 수단 30셀 공식 원장에 등재됩니다.\n"
              "상세 111건 원장: COVERAGE_COMPLETENESS_PROOF.md 및 web/ 오프라인 검산 엔진 탭 6 (https://github.com/iamywl/SWEET_HOME)")

    # =========================================================================
    # SLIDE 5: 2-YEAR TOTAL COST & SME 90% TAX TRAP
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    add_header_footer(s5, 5, "04 · 비용·절세 구조",
                      "주거 트랙별 월 실질비용 비교 & 중기 90% 감면 × 월세공제 소멸 함정",
                      "중기 90% 감면으로 결정세액이 극소화되어 월세 세액공제(월세 60만 기준)의 68~88%(실측 67.5~88.0%)가 소멸하므로, 월세 자체를 낮추는 구조가 압도적입니다.",
                      "근거: P05 §4.1 · P07 · P11 제4장 (소득세법 §59의4⑨ 표준세액공제 13만 배제 · 2026 10원 절사 일관 기준)")

    # Left: Monthly Net Housing Cost Bar Chart
    add_card(s5, 0.42, 1.02, 6.45, 4.30, title="■ 대표 실제 단지·트랙별 월 실질주거비 비교 (공용관리비 기준 · 1원 검산)",
             accent_top=C_BLUE, title_size=10.8)
    cost_bars = [
        ("CX-12 가양 전세 9천 (버팀목)", 242488, "24.2만 (7.3%)", C_GREEN),
        ("CX-04 포레나당산 SH 공공", 367435, "36.7만 (11.1%)", C_GREEN),
        ("CX-01 당산 효성 (버팀목 1.5억)", 443100, "44.3만 (13.4%)", C_BLUE),
        ("CX-01 당산 효성 (서울이자 1.71억)", 471535, "47.2만 (14.3%)", C_BLUE),
        ("CX-19 삼성 마에스트로 SH 공공", 561122, "56.1만 (17.0%)", C_BLUE),
        ("CX-11 등촌 아르체움 (소액버팀목)", 598355, "59.8만 (18.1%)", C_INDIGO),
        ("CX-12 가양 브릿지 월세 500/55", 621527, "62.2만 (18.8%)", C_AMBER),
        ("CX-14 왕십리 청아진 (서울이자)", 686805, "68.7만 (20.8%)", C_AMBER),
        ("CX-21 역삼 오피스텔 1,000/100", 1136527, "113.7만 (34.4%)", C_RED),
    ]
    draw_hbar_chart(s5, 0.52, 1.46, 6.22, 3.72, cost_bars, max_val=1200000, label_w=2.45, val_w=1.22, font_pt=8.4)

    # Bottom Left Callout: 2-Year Savings + Corp Housing Win-Win
    add_rect(s5, 0.42, 5.44, 6.45, 1.53, fill=C_GREEN_BG, border=C_GREEN_BD, border_pt=0.9, rounded=True)
    add_textbox(s5, 0.56, 5.52, 6.18, 0.28, "★ 2년 누적 절감 효과 & 법인 사택 비과세 Win-Win (P7)", size_pt=10.2, bold=True, color=C_GREEN)
    add_rich_bullets(s5, 0.56, 5.82, 6.18, 1.08, [
        ("당산 전세(44.3만) vs 역삼 월세(113.7만): ", "매월 693,427원 절감 → 2년 누적 1,664만 2,248원 순저축 격차!"),
        ("법인 임차 사택(월 60만 추가복지 전제): ", "근로자 연 140만+ & 회사 4대보험·퇴직충당 연 130만+ = 노사 합산 연 270만+ 절감 + 보수월액 방어"),
    ], size_pt=8.8, space_after_pt=4.0, line_spacing=1.15)

    # Right Top: Tax Disappearance 3 Brackets Table
    add_card(s5, 7.05, 1.02, 5.86, 3.75, title="▲ 중기 90% 감면 하 월세 세액공제 소멸 증명 (연 과세 4,260만)",
             accent_top=C_RED, title_size=10.8)
    add_textbox(s5, 7.19, 1.44, 5.58, 0.44,
                "소득세법 §59의4⑨: 4대보험 특별소득공제 적용 시 표준세액공제(13만) 배제.\n"
                "세액공제는 '잔여 결정세액' 한도까지만 환급되며 초과분은 전액 소멸합니다.",
                size_pt=8.5, bold=False, color=C_MUTED, line_spacing=1.18)
    tax_headers = ["소득공제 구간 (중기 90%)", "연 잔여 결정세액\n(지방세 포함)", "월 실환급 상한", "월세 60만 소멸액\n(연 134.6만 대비)"]
    tax_rows = [
        ["① 기본+청약 120+카드 150\n(P11 기본 보수 적용)", "161,679원\n(반올림 161,677)", "월 13,473원", "연 118.5만 소멸\n(88.0% 증발)"],
        ["② 절약형 (청약 120+카드 0)\n(감면 200만 캡 도달)", "283,109원\n(절사 283,110)", "월 23,592원", "연 106.3만 소멸\n(79.0% 증발)"],
        ["③ 최소공제 (청약 0+카드 0)\n(인적+4대보험만)", "437,228원\n(반올림 437,213)", "월 36,436원", "연 90.9만 소멸\n(67.5% 증발)"],
        ["④ 비교: 중기 감면 미적용\n(제외업종·대기업)", "2,062,370원\n(①대응 1,616,870)", "월 112,200원\n(전액 환급)", "소멸 0원\n(17% 100% 수령)"],
    ]
    tax_hl = {
        (0, 2): (C_RED_BG, C_RED, True),
        (0, 3): (C_RED_BG, C_RED, True),
        (3, 3): (C_GREEN_BG, C_GREEN, True),
    }
    add_styled_table(s5, 7.19, 1.94, 5.58, 2.68, tax_headers, tax_rows,
                     col_widths=[1.68, 1.32, 1.08, 1.50], header_size=8.0, body_size=7.8,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.RIGHT, PP_ALIGN.RIGHT],
                     cell_highlights=tax_hl)

    # Right Bottom: Actionable Tax Conclusions
    add_card(s5, 7.05, 4.92, 5.86, 2.05, title="■ 세무 구조에서 도출된 3대 실행 원칙",
             accent_top=C_INDIGO, title_size=10.5)
    add_rich_bullets(s5, 7.19, 5.36, 5.58, 1.52, [
        ("전세·반전세 절대 우위: ", "2027 월세공제 한도 1,400만 확대에도 감면 기간 중 환급 상한 불변 → 주거비 원가 절감이 핵심"),
        ("전세대출 이자공제 잔존: ", "버팀목 이자 40% 소득공제는 최소공제 ③ 기준 연 15~20만 실절감 유지 (①구간 약 2.6만 · ② 약 12.2만)"),
        ("감면 기간 저축 우선순위: ", "세액공제형 연금저축·IRP 대신 비과세 서민형 ISA·드림청약·청년미래적금 집중 (연봉 5,500만+ 시 전환)"),
    ], size_pt=8.5, space_after_pt=3.2, line_spacing=1.14)

    set_notes(s5,
              "주거 트랙별 월 실질비용 및 중기 90% 감면 월세 세액공제 소멸 구조. "
              "결정세액 0원이 되어도 「공공주택 특별법 시행규칙」 별표 6의6 및 「생애최초 주택 특별공급 운용지침」상 '소득세 납부 연도'로 인정됩니다.\n"
              "출처: https://www.hometax.go.kr | P05 §4.1 | P11 제4장")

    # =========================================================================
    # SLIDE 6: STEP 0 4 GATES & D-DAY TO 5-YEAR TIMELINE
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    add_header_footer(s6, 6, "05 · 대출 병목 & 일정",
                      "신입사원 대출 병목 돌파 (Step 0 4대 Gate) & D-day ~ 5년 타임라인",
                      "입사 직후 가계약을 먼저 넣으면 대출 접수 불가·한도 축소로 계약금 몰취 위험 → 4대 Gate 통과 후 계약이 원칙입니다.",
                      "근거: ROADMAP.md §1~§2 · P07 · P11 Step 0 · 주택도시기금 FAQ · SOCO boardId=6253")

    # Top: 4 Gate Cards
    gates = [
        ("GATE 1 · 2.5~3개월 대출 공백기", C_RED,
         "• 버팀목·서울이자: 온전한 1개월 만근 급여명세서 필수\n"
         "• 대출희망일(잔금): 신청일 + 최소 30일(4~6주) 이후\n"
         "▶ 돌파: 입사 후 2~3개월은 P7 원룸텔·코리빙 또는 무대출 저보증 월세(CX-12 500/55만) 경유"),
        ("GATE 2 · 재직 1년↓ 2,000만 제한", C_AMBER,
         "• 기금 규정상 재직 1년 미만 2천만 이하 제한 단서 존재\n"
         "• 계약 전 수탁은행 5곳(우리·국민·하나·신한·농협)에서 HF/HUG 보증 전액 가심사 필수\n"
         "▶ 우회: SH 공공 당첨 시 상호전환(보증금 50% 감액, 연 2.5%) 활용"),
        ("GATE 3 · 하나은행 한도 & 연 5천 경계", C_BLUE,
         "• 서울시 이자지원(최대 2억·90%)은 HF 소득차등 한도 → 하나은행 사전 가심사 전 1.71~2.0억 확정 불가\n"
         "• 재직 1년↓ 월환산 연소득(상여 포함)이 5,000만(월 416.7만) 초과 시 버팀목·서울이자·HUG 60% 전원 탈락"),
        ("GATE 4 · 종료·생애1회·한시 우대", C_INDIGO,
         "• 청년안심 0% 무이자 지원: 2025.7.1 신규 종료(boardId=6253)\n"
         "• 서울시 이자지원: 생애 1회·공공 이사 시 중단 → 단기 브릿지 소진 절대 금지!\n"
         "• 버팀목: 국토부 고시 변동금리 2.60%, 중기우대 0.3%p 최대 4년 한시"),
    ]
    gx = 0.42
    for g_title, g_col, g_body in gates:
        add_card(s6, gx, 1.02, 2.98, 2.75, title=g_title, accent_top=g_col, title_color=g_col, title_size=9.7)
        add_textbox(s6, gx + 0.12, 1.48, 2.74, 2.20, g_body, size_pt=8.4, bold=False, color=C_BODY, line_spacing=1.22)
        gx += 3.17

    # Bottom: 5-Phase Horizontal Timeline
    add_textbox(s6, 0.42, 3.92, 12.49, 0.30,
                "■ 입사 D-day ~ 5년 내 집 마련 마스터 실행 타임라인 (2026.12 ~ 2031)",
                size_pt=11.2, bold=True, color=C_NAVY)

    phases = [
        ("PHASE 1\nD-day (26.12)", C_NAVY,
         "• 12.31 이전 입사·취득 협의\n• 드림청약 가입/전환(월 25만)\n• SH 청년안심·매입·행복 알림\n• 회사 주업종·식대 20만 확인\n• 단독세대주 분리 계획 확정"),
        ("PHASE 2\n0~3개월 (초기)", C_BLUE,
         "• 중기 90% 감면 신청서 제출\n• P7 브릿지(무대출) 2~3개월\n• HR 사택·우대저축 3년형 협의\n• 수탁은행·하나은행 Step 0\n• 만근 후 잔금 4~6주 본계약"),
        ("PHASE 3\n3~12개월 (2027)", C_INDIGO,
         "• 1Q: 청년미래적금 3차·씨앗펀드\n• 4~5월: 서울시 월세(해당 시)\n• 연중: SH 공공 매 회차 지원\n• 만 30세(27년) 무주택 기산·디딤돌\n• HUG 가입 + 40만 환급 완료"),
        ("PHASE 4\n1~3년 (28~29)", C_GREEN,
         "• 2년 만기: 묵시적 갱신 금지!\n  (서면 갱신요구권+보증 갱신)\n• 10% 상환 vs +0.2%p 판단\n• 연봉 5천 돌파 시 P9 연장 대응\n• 3년형 우대저축·미래적금 만기"),
        ("PHASE 5\n3~5년 (29~31)", C_AMBER,
         "• 시드 1.3~1.8억+ 확보\n• 뉴홈 청년특공 (드림대출 3억)\n• 중기 장기근속 특공(3·5년)\n• 결혼 시: 서울시 신혼(3억) /\n  출산 신생아(2.4억) / 미리내집"),
    ]
    px = 0.42
    for idx_p, (p_head, p_col, p_txt) in enumerate(phases):
        add_rect(s6, px, 4.30, 2.38, 0.54, fill=p_col, rounded=True)
        add_textbox(s6, px + 0.05, 4.33, 2.28, 0.48, p_head, size_pt=9.2, bold=True, color=C_WHITE,
                    align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
        add_rect(s6, px, 4.90, 2.38, 2.06, fill=C_WHITE, border=C_BORDER, border_pt=0.8, rounded=True)
        add_textbox(s6, px + 0.10, 4.98, 2.18, 1.92, p_txt, size_pt=8.3, bold=False, color=C_BODY, line_spacing=1.22)
        if idx_p < 4:
            add_textbox(s6, px + 2.38, 4.38, 0.15, 0.36, "▶", size_pt=10.0, bold=True, color=C_MUTED,
                        align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
        px += 2.53

    set_notes(s6,
              "신입사원 대출 병목 4대 Gate와 5년 마스터 타임라인. 2년 만기 묵시적 갱신은 HUG 반환보증 면책 위험이 있으므로 반드시 서면 갱신계약서 + 보증 갱신을 진행해야 합니다.\n"
              "출처: https://nhuf.molit.go.kr | https://enhuf.molit.go.kr | https://soco.seoul.go.kr/youth/bbs/BMSR00013/view.do?boardId=6253&menuNo=400018")

    # =========================================================================
    # SLIDE 7: 7 GOLDEN NEIGHBORHOODS COMPARISON
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    add_header_footer(s7, 7, "06 · 7대 골든 권역",
                      "여의도(YBD) × 선릉(GBD) 7대 골든 권역 통근 · 혼잡 · 자치구 보너스",
                      "출근 비중(여의도 vs 선릉), 9호선 혼잡 회피 여부, 자치구 중복 제외 조건까지 한 번에 비교합니다.",
                      "근거: P06 · P10 제2장 · P11 제3장 · 서울시 9호선 혼잡도(2026.12.01 발표) · 8대 자치구 공고 원문")

    n7_headers = ["권역 (자치구·노선)", "여의도 / 선릉\n소요시간", "환승 · 혼잡도 핵심 팩트", "추천 출구 vs 회피 구역", "자치구 보너스 & 중복 제외 단서"]
    n7_rows = [
        ["① 당산 · 선유도\n(영등포 · 2·9급)", "여 3~8분\n선 26~38분", "2·9호선 이중 보험 · 당산역 2호선 무환승(36분) 대안 가능", "추천: 당산 3~5·11·12번, 선유도 1번\n회피: 당산 1·2·6번 먹자·2호선 고가", "#93 만 29세 중개감면 20%(환산 9,500만 미만·27 생일 전) · #95 안심홈세트"],
        ["② 영등포구청 · 문래\n(영등포 · 2·5호선)", "여 5~8분\n선 32~36분", "9호선 완전 회피! 여의도 5호선·선릉 2호선 양방향 무환승", "추천: 영등포구청 4·6번(포레나당산)\n회피: 1호선 지상철·도림브라보 민간", "#93 만 29세 중개감면(9,500만 미만·SH/1억+ 비적용) · #95 안심홈세트"],
        ["③ 노량진 · 상도 · 사당\n(동작 · 1·9급·2·4)", "여 3~4분\n선 19~27분", "양방향 물리 최단 · 단 9급행 최혼잡(동작 190%·노량진 187%)", "추천: 노량진 4·6번 대로변 신축\n회피: 1호선 저층·본동 언덕·코브 민간", "#89 월세 200만/전세이자 150만 무소득 추첨(공공·서울이자 중복제외 확인)"],
        ["④ 염창 · 등촌 · 가양\n(강서 · 9급·9일반)", "여 7~13분\n선 28~35분", "가성비 최강 · 여의도행은 등촌·염창 9일반(12분) 우회 쾌적", "추천: 염창 1·2번(강서)·가양 1~4번\n회피: 염창 3·4번(양천)·공항대로·화곡", "#99 안심홈세트 · 무료법률상담 (비상 시 #100 전세피해 종합지원)"],
        ["⑤ 왕십리 · 행당\n(성동 · 2·5·분당)", "여 30~35분\n선 11~12분", "왕십리 양방향 100% 무환승(9호선 0%) · 행당역은 선릉 1환승", "추천: 왕십리 1·2·6번 평지\n회피: 금호·응봉·행당 급경사 언덕", "#90 성동형 월세 240만(재산 1.3억↓·안심/이자 중복확인) · #101 이음이사"],
        ["⑥ 신림 · 봉천 · 벤처\n(관악 · 2·신림선)", "여 18~35분\n선 17~23분\n(벤처 32~38)", "선릉 2호선 직통 · 샛강역은 9일반 전용(급행 미정차) 유의", "추천: 신림 1·2·7·8번·서울대입구 1·2\n회피: 신림 3~6번 유흥·도림천 반지하", "#92 주거개선비 20만(중위150↓·자부담10%) · 중개감면(7,500만↓) · 관악형 월세(60점 열위)"],
        ["⑦ 선정릉 · 선릉 · 역삼\n(강남 · 9급·분당·2)", "여 16~28분\n선 도보 2~15분", "선정릉 9급 하선 혼잡 완화(188→156%) · 일반 원룸 97만↑ 한계", "추천: 선정릉 1번·선릉 10번 안심공공\n회피: 언주 7번 후면 언덕·일반 월세", "#87 이자 180만(시중 일반대출 한정·버팀목/서울이자/공공 제외) · STAY.G 무료"],
    ]
    n7_hl = {
        (0, 0): (C_BLUE_SOFT, C_BLUE, True),
        (1, 0): (C_GREEN_BG, C_GREEN, True),
        (4, 0): (C_GREEN_BG, C_GREEN, True),
        (6, 4): (C_AMBER_BG, C_AMBER, True),
    }
    add_styled_table(s7, 0.42, 1.02, 12.49, 5.20, n7_headers, n7_rows,
                     col_widths=[1.82, 1.25, 2.75, 2.92, 3.75], header_size=8.8, body_size=8.0,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT],
                     cell_highlights=n7_hl)

    # Bottom Decision Bar
    add_rect(s7, 0.42, 6.32, 12.49, 0.66, fill=C_NAVY, rounded=True)
    add_textbox(s7, 0.58, 6.38, 12.15, 0.54,
                "▶ 출근 비중별 1초 압축 공식:   [여의도 7:3] 당산(CX-01) · 영등포구청(CX-04) · 가양(CX-12)   |   "
                "[5:5 무환승] 왕십리(CX-13·14) · 영등포구청(CX-04)   |   "
                "[선릉 7:3] 삼성(CX-19 SH) · 선정릉(CX-20) · 서울대입구(CX-18)",
                size_pt=9.6, bold=True, color=C_WHITE, valign=MSO_ANCHOR.MIDDLE)

    set_notes(s7,
              "7대 골든 권역 비교. 염창역 1·2번은 강서구(평지), 3·4번은 양천구 목2동이며, BX201은 봉천동 소재이나 최인접 역은 서울대입구역 1·2번 출구입니다.\n"
              "출처: https://www.ydp.go.kr | https://www.dongjak.go.kr | https://www.sd.go.kr | https://www.gwanak.go.kr | https://www.gangnam.go.kr")

    # =========================================================================
    # SLIDE 8: AI AUTONOMOUS IMJANG OVERVIEW (57 COMPLEXES & 3 X ALERTS)
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    add_header_footer(s8, 8, "07 · AI 온라인 임장 총괄",
                      "AI 자율 온라인 임장 총괄: 통합 57개 실제 단지 & 보증사고 경보(X 3곳)",
                      "핵심 7권역(CX 21) + 7호선 전구간(L7 18) + 선릉 확장(SL 18) = 총 57개 실존 단지의 전세·월세·HUG 사고 이력을 완결했습니다.",
                      "근거: P11·P12·P13 · SOCO/SH 공식 모집공고 · 서울시 팩트브리핑(2026.03.19·11.12·12.18) · 서울동부지법 2025타경51068")

    # Top 4 KPI Tiles
    k8 = [
        ("57개 실존 단지 전수", "CX 21 + L7 18 + SL 18 (25개 구)\n공고확정 vs 2026 참고범위 분리", C_BLUE, C_BLUE_SOFT),
        ("S 최우선 15 · A 우수 25", "추천권 총 40곳 (전세·월세·공공)\n1원 단위 python3 Decimal 검산", C_GREEN, C_GREEN_BG),
        ("B 조건부·제약 14곳", "자본 5~8천·월세 RIR 34%+\n노원 72~78분 통근 컷오프 포함", C_AMBER, C_AMBER_BG),
        ("X 보증사고 경보 3곳", "CX-06 도림 · CX-09 코브 · SL-03 잠실\n민간임대분 100% 금지 (SH 분리)", C_RED, C_RED_BG),
    ]
    kx = 0.42
    for kt, kd, kc, kbg in k8:
        add_rect(s8, kx, 1.00, 2.98, 1.06, fill=kbg, border=kc, border_pt=0.9, rounded=True)
        add_textbox(s8, kx + 0.12, 1.05, 2.74, 0.28, kt, size_pt=10.5, bold=True, color=kc)
        add_textbox(s8, kx + 0.12, 1.36, 2.74, 0.64, kd, size_pt=8.3, bold=False, color=C_BODY, line_spacing=1.18)
        kx += 3.17

    # Left: 5 Real Fact Corrections + Rating Cutoff Table
    add_card(s8, 0.42, 2.20, 6.72, 4.76, title="■ AI 자율 실사 핵심 팩트 교정 & 통합 57선 등급 판정 기준",
             accent_top=C_BLUE, title_size=10.5)
    add_rich_bullets(s8, 0.56, 2.62, 6.44, 2.18, [
        ("① 역·위치 팩트 교정: ", "BX201→서울대입구 1·2번 / 효성해링턴→당산 11번 / 포레나당산→영등포구청 6번 / 상도 휴엔하임→장승배기 4번"),
        ("② 선릉 버스 반전 교정: ", "360번이 진짜 여의도↔선릉 직통 · 341 강동 직통 · 242/3412/420 선릉 미정차"),
        ("③ 7호선·수인분당 비서울 차단: ", "광명(철산·광명사거리) & 성남(복정 2번·가천대~모란) 연 330~400만 손실 분리"),
        ("④ 청년안심 차량·무이자 최신화: ", "차량 전면금지 2023.6 폐지(4,542만↓ 허용·주차 확인) / 보증금 무이자 2025.7.1 종료"),
        ("⑤ 초기 미가입 해소 분리: ", "더포디엄 830(L7-13)·세이지움 개봉·도곡 더써밋 가입 해소(1년 갱신 증권 재확인)"),
    ], size_pt=8.3, space_after_pt=2.8, line_spacing=1.12)

    g_headers = ["등급 (57선)", "통근 · 비용 컷오프", "권리·보증 판정 로직"]
    g_rows = [
        ["S (15곳)", "양방향 35분↓/무환승 & 월 ≤70만(RIR ≤21%)", "SH·LH 공공(0원) 또는 KB시세 대단지·공공비율 45%+ 신축"],
        ["A (25곳)", "초근접+1환승 & 월 ≤85만(RIR ≤26%)", "HUG 90%/126%·#03 반전세·임대보증서 검증 통과 시 대안"],
        ["B (14곳)", "자본 5~8천 / 90만 캡 이탈 / D2D 50~78분", "정책효율·저축률·통근 컷오프(L7-18 노원 등) 조건부 비교군"],
        ["X (3곳)", "입지 무관 — 권리 결함 단독 즉시 격리", "보증 미갱신·강제경매 실증 사고 단지 (민간 100% 금지)"],
    ]
    g_hl = {(0, 0): grade_hl("S"), (1, 0): grade_hl("A"), (2, 0): grade_hl("B"), (3, 0): grade_hl("X")}
    add_styled_table(s8, 0.56, 4.92, 6.44, 1.90, g_headers, g_rows,
                     col_widths=[0.95, 2.55, 2.94], header_size=8.2, body_size=7.8,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT], cell_highlights=g_hl)

    # Right: Three High-Contrast Crimson Alert Cards for X Complexes (CX-06, CX-09, SL-03)
    x_cards = [
        ("[경보 1 · X] CX-06 도림브라보 (가입 후 갱신 거절형)",
         "영등포구 도신로 59 (SH 공공 18 + 민간 81)\n"
         "• 민간 41세대(일부 보도 43)가 1년 갱신 시 HUG 거절 → 26.1 과태료·일부 경매\n"
         "• 판정: 민간 81세대 100% 계약 금지(X) / SH 공공 18세대만 안전 분리"),
        ("[경보 2 · X] CX-09 사당역 코브 (당초 미가입·경매형)",
         "동작구 남부순환로269길 8 (SH 공공 24 + 민간 128)\n"
         "• 민간 85세대(약 104억) 선순위 근저당·강제경매 → 80명 사기피해·선지급 10명\n"
         "• 판정: 민간 128세대 100% 계약 금지(X) / SH 공공 24세대만 안전 분리"),
        ("[경보 3 · X] SL-03 잠실 센트럴파크 (238억 최대 경매형)",
         "송파구 잠실새내역 4번 3~5분 (SH 공공 71 + 민간 146)\n"
         "• 민간 142세대 약 238억 강제경매(2025타경51068 · 2차 27.02.01 · 후순위 ~6% 배제)\n"
         "• 판정: 민간 146세대 100% 금지(X) / SH 공공 71세대 분리(공용부 관리 확인)"),
    ]
    xy = 2.20
    for xt, xb in x_cards:
        add_card(s8, 7.32, xy, 5.59, 1.50, title=xt,
                 fill=C_RED_BG, border=C_RED_BD, accent_top=C_RED, title_color=C_RED, title_size=9.5)
        add_textbox(s8, 7.45, xy + 0.42, 5.34, 1.02, xb, size_pt=8.0, bold=False, color=C_BODY, line_spacing=1.18)
        xy += 1.63

    set_notes(s8,
              "AI 자율 온라인 임장 통합 57개 실제 단지 총괄 및 3대 보증사고 경보(X) 실증. "
              "서울시 팩트브리핑 2026.03.19(mediahub 2017517), 2026.11.12(mediahub 2020050), 2026.12.18(mediahub 2020407) 공식 확인. "
              "보충 인접 X 경보: 광진 옥산그린타워(등록말소)·도봉 에드가쌍문(약 117가구 경매).\n"
              "출처: https://mediahub.seoul.go.kr/archives/2020050 | https://mediahub.seoul.go.kr/archives/2020407")

    # =========================================================================
    # SLIDE 9: COMPLEXES 1 (CX-01 ~ CX-06)
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    add_header_footer(s9, 9, "08 · 실사 ① 영등포축",
                      "실제 단지 실사 ① 여의도 초근접축: 당산·선유도 · 영등포구청·문래 (CX-01~06)",
                      "자력 즉시입주 1픽(CX-01 효성해링턴)과 SH 공공 청약 1픽(CX-04 포레나당산)이 공존하는 핵심 권역입니다.",
                      "근거: P11 제2~3장 · 공공·안심 [공고확정] / 일반 오피스텔 [2026 참고범위] · 공용관리비 기준(개별 공과금·부대현금 별도)")

    c9_headers = ["ID", "실제 단지명 (유형)", "최인접 역 · 출구", "준공 · 세대수", "임대료 · 최적 금융트랙", "초기현금 / 월 실질비", "HUG 리스크 & 3분 핀포인트 체크", "등급"]
    c9_rows = [
        ["CX-01", "당산역 효성해링턴 타워\n(주거용 오피스텔)", "2·9급 당산역 11번\n도보 1~2분", "2015년\n총 734실", "23㎡ 전 1.9억 [2026 참고범위]\n버팀목 1.5억 / 서울이자(공용 11.5)", "4,000만 / 443,100원\n(서울: 1,900만 / 471,535)", "KB 하위 2.11억↑ 필수(1.8억↓ 협상)\n주거용·전입·2호선 고가 방음 체크", "S"],
        ["CX-02", "당산역 데시앙 루브\n(주거용 오피스텔)", "2·9급 당산역 11번\n100~130m (1~2분)", "2014.01\n총 350실", "25~28㎡ 전 2.0억 [2026 참고범위]\n버팀목 1.5억 / 서울이자(공용 15)", "5,000만 / 478,100원\n(부대 포함 5,182만 주의)", "KB 하위 2.22억↑ 필수 · 1.95억↓ 협상\n2014년식 보일러·결로·관리비 실물", "A"],
        ["CX-03", "선유도 더채움\n(단지형 오피스텔)", "9호선 선유도역 1번\n도보 3~5분", "2022.04\n총 143실(3동)", "21.9㎡ 전 2.3억 [2026 참고범위]\n서울이자 2.0억(28㎡ 3.2~3.6억 경고)", "3,000만 / 527,000원\n(부대 포함 총 약 3,208만)", "21.9㎡ 기준시가 1.83억↑ 필수\n복층 위반건축물·안양천 차수판 확인", "A"],
        ["CX-04", "영등포구청역 포레나당산\n(청년안심주택)", "2·5 영등포구청 6번\n146m (도보 2분)", "2022.12\n496(공87·민409)", "SH 17㎡ 4,725/20.8만 [공고확정]\n버팀목(민간 7,962/37만: 600,379원)", "945만 / 367,435원\n(RIR 11.1% · 최강 공공)", "SH 공공 안전(0원) / 민간 대규모 근저당 대출한도·가압류·HUG 확인", "S\n(공공)"],
        ["CX-05", "문래 롯데캐슬\n(공공지원민간 복합)", "2호선 도림천역\n도보 8~10분", "2020.04\n737(OT 238)", "OT 23㎡ 1억/40만 [공고범위 예시]\n버팀목 HF 8,000만(법인임대)", "2,000만 / 677,598원\n(등록임대 25% 포함)", "대기업 운영 안전 · 단 도림천→신도림 환승 40~45분 · 분양전환 미보장", "B"],
        ["CX-06", "도림브라보\n(청년안심 — 사고 경보)", "1·2 신도림역 2번\n900~910m (11~15분)", "2021.11\n99(공18·민81)", "민간 41세대 HUG 갱신 거절\n과태료 3천만·일부 경매 개시", "민간 계약 금지(X)\n(SH 공공 18세대만 안전)", "[경보] 가입 후 갱신 거절 실증 단지\n민간 매물 1초 패스 · 1년 갱신 교본", "X\n(민간)"],
    ]
    c9_hl = {(i, 7): grade_hl(c9_rows[i][7]) for i in range(6)}
    c9_hl[(5, 5)] = (C_RED_BG, C_RED, True)
    c9_hl[(5, 6)] = (C_RED_BG, C_RED, True)
    add_styled_table(s9, 0.42, 1.00, 12.49, 5.15, c9_headers, c9_rows,
                     col_widths=[0.68, 1.85, 1.48, 1.15, 2.28, 1.72, 2.65, 0.68],
                     header_size=8.4, body_size=7.9,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT, PP_ALIGN.CENTER],
                     cell_highlights=c9_hl)

    add_rect(s9, 0.42, 6.26, 12.49, 0.72, fill=C_BLUE_SOFT, border=C_BLUE_BORDER, border_pt=0.9, rounded=True)
    add_textbox(s9, 0.56, 6.32, 12.20, 0.60,
                "▶ 영등포축 실행 결론:  ① 종잣돈 3~5천 자력 즉입주는 734실 대단지 CX-01 당산 효성해링턴(버팀목 44.3만 / 서울이자 47.2만) 1픽!  "
                "② 매 회차 SH 청약은 CX-04 포레나당산 SH 공공 17㎡(월 36.7만·여의도 5분·선릉 2호선 무환승) 최우선 공략!  "
                "③ CX-06 도림브라보 민간임대분(81세대)은 100% 회피(X).",
                size_pt=9.1, bold=True, color=C_NAVY, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.22)

    set_notes(s9,
              "실제 단지 실사 ① 당산·선유도 및 영등포구청·문래·도림 (CX-01~CX-06). "
              "CX-01·CX-02는 2026 참고범위, CX-04·CX-06 SH 공공은 공식 공고확정가입니다.\n"
              "출처: https://soco.seoul.go.kr/youth/pgm/home/yohome/view.do?menuNo=400002&homeCode=20000475 | https://rt.molit.go.kr")

    # =========================================================================
    # SLIDE 10: COMPLEXES 2 (CX-07 ~ CX-12)
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    add_header_footer(s10, 10, "09 · 실사 ② 9호선축",
                      "실제 단지 실사 ② 9호선 최단·가성비축: 노량진·사당 · 염창·등촌·가양 (CX-07~12)",
                      "물리 최단 노량진 신축 공공(CX-07)과 21선 최저 주거비 RIR 7.3%(CX-12)를 확보하고, 사당 코브 민간(CX-09)을 차단합니다.",
                      "근거: P11 제2~3장 · SH·SOCO [공고확정] / 일반 오피스텔 [2026 참고범위] · HUG 1억 이하 0.172% 1원 검산")

    c10_headers = ["ID", "실제 단지명 (유형)", "최인접 역 · 출구", "준공 · 세대수", "임대료 · 최적 금융트랙", "초기현금 / 월 실질비", "HUG 리스크 & 3분 핀포인트 체크", "등급"]
    c10_rows = [
        ["CX-07", "노량진역 더써밋타워\n(청년안심주택)", "1·9급 노량진 4번\n바로 앞 (도보 1분)", "2024.04\n299(공40·민259)", "SH 18㎡ 5,275/23.3만 [공고확정]\n버팀목(소액 1천: 331,461원)", "1,055만 / 402,085원\n(소액: 4,275만 / 331,461)", "SH 안전(0원) / 민간 보증서 유선확인\n9급 최혼잡(노량진 187%)·1호선 소음", "S\n(공공)"],
        ["CX-08", "노량진역 한강더퍼스트\n(청년안심 — 26신축)", "1·9급 노량진 6번\n180m (도보 1~2분)", "2026.10\n260(공72·민188)", "민간 일반 18㎡ 9,700/56만 [공고확정]\n서울이자 90%(8,730만)", "970만 / 833,984원\n(공공 72세대 재공급 대기)", "준공 직후 보존등기·신축 PF 근저당·\nHUG 보증서 완료 및 동작 #89 중복확인", "A"],
        ["CX-09", "사당역 코브(COVE)\n(청년안심 — 사고 경보)", "2·4 사당역 7번\n250~266m (3~4분)", "2024년\n152(공24·민128)", "민간 85세대(104억) 강제경매\n80명 사기피해·선지급 10명", "민간 계약 금지(X)\n(SH 공공 24세대만 안전)", "[경보] 당초 미가입·선순위 경매 실증\n일부보증·미가입 동의서 절대 거부!", "X\n(민간)"],
        ["CX-10", "염창역 한강 투웨니퍼스트\n(투룸형 오피스텔)", "9급 염창역 1번\n도보 3~5분 (강서 평지)", "2022년\n총 156실(3동)", "28~29㎡ 전 2.6억 [2026 참고범위]\n서울이자 2.0억(40만 초과 9,760)", "6,000만 / 527,407원\n(자본 6천+부대 220만 부담)", "KB 90%·기준시가 126%·선순위 60%·\n신탁 검증 필수 · 5천 종잣돈 초과 제약", "B"],
        ["CX-11", "등촌역 아르체움\n(청년안심주택)", "9일반 등촌역 3번\n바로 앞 (도보 1분)", "2025년\n156(공52·민104)", "특공 20㎡ 8,400/44만 [공고확정]\n자본 50%+소액버팀목(공용 7.5만)", "4,200만 / 598,355원\n(서울이자: 840만 / 663,860)", "공공비율 33%·9일반 여의도 12분 쾌적\n공항대로 8~10차로 정면 방음·HUG 확인", "A"],
        ["CX-12", "동양트레벨스카이\n(주거용 오피스텔)", "9급 가양역 1번\n400~460m (5~7분)", "2003.12\n총 221실", "전 9,000만 [2026 참고범위](버팀목)\n브릿지 무대출 월세 500/55만", "1,800만 / 242,488원\n(월세 500/55: 621,527원)", "RIR 7.3% 최저! 매매 1.0~1.1억 대비\nKB 90%(0.90~0.99억) 엄수·지역난방", "A"],
    ]
    c10_hl = {(i, 7): grade_hl(c10_rows[i][7]) for i in range(6)}
    c10_hl[(2, 5)] = (C_RED_BG, C_RED, True)
    c10_hl[(2, 6)] = (C_RED_BG, C_RED, True)
    c10_hl[(5, 5)] = (C_GREEN_BG, C_GREEN, True)
    add_styled_table(s10, 0.42, 1.00, 12.49, 5.15, c10_headers, c10_rows,
                     col_widths=[0.68, 1.85, 1.48, 1.15, 2.28, 1.72, 2.65, 0.68],
                     header_size=8.4, body_size=7.9,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT, PP_ALIGN.CENTER],
                     cell_highlights=c10_hl)

    add_rect(s10, 0.42, 6.26, 12.49, 0.72, fill=C_GREEN_BG, border=C_GREEN_BD, border_pt=0.9, rounded=True)
    add_textbox(s10, 0.56, 6.32, 12.20, 0.60,
                "▶ 9호선축 실행 결론:  ① 초저비용 자력 진입은 CX-12 동양트레벨스카이(전세 9천 월 24.2만 / 브릿지 500·55만 총 631만·생애 1회 보존)!  "
                "② 양방향 최단 공공은 CX-07 노량진 더써밋 SH(월 33.1~40.2만), 신축 특공은 CX-11 등촌 아르체움(소액버팀목 59.8만)!  "
                "③ CX-09 사당역 코브 민간(128세대) 절대 회피(X).",
                size_pt=9.1, bold=True, color=C_GREEN, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.22)

    set_notes(s10,
              "실제 단지 실사 ② 노량진·사당 및 염창·등촌·가양 (CX-07~CX-12). "
              "CX-12는 2003년 준공 지역난방 구축이므로 온수 분배기·구동기·외풍을 점검하고 전세 9,000만 이하(KB 90%)를 엄수해야 합니다.\n"
              "출처: https://www.i-sh.co.kr | https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp | https://mediahub.seoul.go.kr/archives/2020050")

    # =========================================================================
    # SLIDE 11: COMPLEXES 3 (CX-13 ~ CX-18)
    # =========================================================================
    s11 = prs.slides.add_slide(blank)
    add_header_footer(s11, 11, "10 · 실사 ③ 성동·관악축",
                      "실제 단지 실사 ③ 무환승 쾌적 & 최저비용축: 왕십리 · 신림·서울대입구 (CX-13~18)",
                      "9호선을 완전히 피하는 왕십리 양방향 100% 무환승 신축(CX-13·14)과 1천만 구간 관악 초역세권(CX-16·18)을 실사했습니다.",
                      "근거: P11 제2~3장 · SOCO [공고확정] / 일반 오피스텔 [2026 참고범위] · 성동구/관악구 중복 제외 단서 반영")

    c11_headers = ["ID", "실제 단지명 (유형)", "최인접 역 · 출구", "준공 · 세대수", "임대료 · 최적 금융트랙", "초기현금 / 월 실질비", "HUG 리스크 & 3분 핀포인트 체크", "등급"]
    c11_rows = [
        ["CX-13", "왕십리역 라봄성동\n(청년안심주택)", "2·5·분당 왕십리 6번\n450m (도보 6분)", "2025.08\n346(공165·민181)", "특공 19㎡ 9,600/41만 [공고확정]\n(일반 50% 1.14억/49만: 79.7만 A)", "960만 / 682,051원\n(일반 50%: 1,140만 / 796,837)", "공공비율 47.7%(165세대) 최상!\n5↔분당 승강장 실측·마장 방향 환기", "S\n(공·특)"],
        ["CX-14", "왕십리역 청아진\n(청년안심 — 26신축)", "2·5·분당 왕십리 1·2\n450m (도보 7분)", "2026년\n266(공133·민133)", "특공 18㎡ 7,000/47만 [공고확정]\n(공고 8.4만·보수 9.5만) 소액/서울이자", "3,500만 / 632,216원\n(서울이자: 700만 / 686,805)", "공공 50%(133세대)·26 신축 PF/등기·\n18㎡ 실측·성동월세 중복제외 사전확인", "S\n(특공)"],
        ["CX-15", "왕십리역 요진 와이하우스\n(복층 오피스텔)", "2·5·분당 왕십리 2번\n300m (도보 4분)", "2022.06\n총 112실", "29㎡ 전 3.0~3.3억 [2026 참고범위]\n(3.1억+ 3억캡·1억/95만 월90캡 이탈)", "2,000만 / 1,231,993원\n(RIR 37.3% 고비용 경고)", "정책대출 캡 이탈 · 복층 냉난방비 폭탄\n건축물대장 복층 위반 여부 확인", "B"],
        ["CX-16", "신림역 최강타워\n(청년안심주택)", "2·신림 신림역 1번\n도보 1~2분 (평지)", "2023.07\n299(공79·민220)", "18㎡ 5,500/38만 [공고범위 예시]\n서울이자 90%(4,950만 · 공용 9만)", "550만 / 562,817원\n(RIR 17.1% · 2년+ 장기)", "신림 1번 평지(3~6번 유흥 회피)\n도림천 차수판·HUG 보증서·가압류 확인", "A"],
        ["CX-17", "센터스퀘어 서울대점\n(청년안심주택)", "신림선 서울대벤처 2\n도보 5~7분", "2024.08\n413(공89·민324)", "민간 22~28형 6,500/70만 [공고확정]\n서울이자 90%(5,850만)", "650만 / 912,143원\n(RIR 27.6% · 월세 부담)", "선릉 2호선 환승 + 샛강 9일반 피로\nSH 공공 89세대 재공급만 선별 공략", "B"],
        ["CX-18", "BX201 서울대청년안심\n(청년안심주택)", "2호선 서울대입구 1·2\n도보 1~2분 (봉천동)", "2022.05\n201(공31·민170)", "15㎡ 5,500/35만 [공고범위 예시]\n2년+ 장기 확정 시 서울이자", "550만 / 527,817원\n(RIR 16.0% · 선릉 18분)", "★봉천역 아닌 서울대입구역 팩트 교정!\n단기 브릿지 시 생애 1회 서울이자 보존", "A"],
    ]
    c11_hl = {(i, 7): grade_hl(c11_rows[i][7]) for i in range(6)}
    c11_hl[(2, 5)] = (C_RED_BG, C_RED, True)
    add_styled_table(s11, 0.42, 1.00, 12.49, 5.15, c11_headers, c11_rows,
                     col_widths=[0.68, 1.85, 1.48, 1.15, 2.28, 1.72, 2.65, 0.68],
                     header_size=8.4, body_size=7.9,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT, PP_ALIGN.CENTER],
                     cell_highlights=c11_hl)

    add_rect(s11, 0.42, 6.26, 12.49, 0.72, fill=C_BLUE_SOFT, border=C_BLUE_BORDER, border_pt=0.9, rounded=True)
    add_textbox(s11, 0.56, 6.32, 12.20, 0.60,
                "▶ 성동·관악축 실행 결론:  ① 9호선 회피 양방향 100% 무환승은 공공비율 48~50%인 CX-13 라봄성동·CX-14 청아진 2강! (CX-15 요진은 3억/90만 캡 이탈 배제)  "
                "② 1천만 구간 2년+ 장기 진입은 여의도·선릉 5:5 CX-16 최강타워(56.3만), 선릉 집중 CX-18 BX201(서울대입구·52.8만) 추천.",
                size_pt=9.1, bold=True, color=C_NAVY, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.22)

    set_notes(s11,
              "실제 단지 실사 ③ 왕십리·행당 및 신림·봉천·서울대입구 (CX-13~CX-18). "
              "CX-13 일반공급 50%는 1억 1,400/49만(월 79.7만 A구간), 특공 50%가 9,600/41만(월 68.2만 S구간)입니다.\n"
              "출처: https://soco.seoul.go.kr/youth/main/main.do | https://www.sd.go.kr | https://www.gwanak.go.kr")

    # =========================================================================
    # SLIDE 12: COMPLEXES 4 (CX-19 ~ CX-21) & FULL 21-COMPLEX RANKING
    # =========================================================================
    s12 = prs.slides.add_slide(blank)
    add_header_footer(s12, 12, "11 · 실사 ④ 강남축 & 총람",
                      "실제 단지 실사 ④ 강남 직주근접축 (CX-19~21) & 21선 비용·등급 총람",
                      "강남권은 SH 공공·특공(CX-19·20)으로만 진입하고, 일반 오피스텔(CX-21 월 113.7만) 대신 타 권역 거주 + STAY.G 무료 연계가 유리합니다.",
                      "근거: P11 제2~3장 · SH·SOCO [공고확정] / 일반 오피스텔 [2026 참고범위] · 강남구 #87 제외 규정(02-3423-6047)")

    c12_headers = ["ID", "실제 단지명 (유형)", "최인접 역 · 출구", "준공 · 세대수", "임대료 · 최적 금융트랙", "초기현금 / 월 실질비", "HUG 리스크 & 강남 실무 주의", "등급"]
    c12_rows = [
        ["CX-19", "삼성동 마에스트로\n(청년안심주택)", "2·분당 선릉 10번\n도보 2분 (8번 200m)", "2023년\n299(공82·민217)", "SH 20㎡ 8,868/30.9만 [공고확정]\n(민간 60% 1.44억/41~43.4: 78.5~80.9)", "1,774만 / 561,122원\n(소액4천: 493,261원)", "선릉 2분 강남 최강 공공(82세대)!\n강남 #87 제외 대상 · STAY.G 무료", "S\n(공공)"],
        ["CX-20", "선정릉역 모아엘가 퍼스트홈\n(청년안심주택)", "9급·분당 선정릉 1번\n도보 2분 (평지)", "2023.01.13\n283(공38·민245)", "14A 일반 50% 6,700/31만 [공고확정]\n(상위평형 예시 1억/55만: 84.0만)", "670만 / 516,008원\n(상위: 1,000만 / 839,781)", "여의도 9급 17분·선릉 도보 10분 최강\n14㎡ 극소형 확인 · 민간 HUG 조회", "A"],
        ["CX-21", "역삼역 센트럴푸르지오시티\n(대단지 오피스텔)", "2호선 역삼역 1번\n도보 6~9분 (선릉 15분)", "2019.04\n총 736실", "17㎡ 1,000/100만 [2026 참고범위]\n(공용 15 · 전세 1.9억 KB 90% 초과 위험)", "1,000만 / 1,136,527원\n(RIR 34.4% 한계 실증)", "전세 KB 90% HUG 거절 위험!\n업무용·전입불가 시 대항력·공제 소멸", "B"],
    ]
    c12_hl = {(0, 7): grade_hl("S"), (1, 7): grade_hl("A"), (2, 7): grade_hl("B"), (2, 5): (C_RED_BG, C_RED, True)}
    add_styled_table(s12, 0.42, 1.00, 12.49, 2.52, c12_headers, c12_rows,
                     col_widths=[0.68, 1.95, 1.48, 1.15, 2.28, 1.72, 2.55, 0.68],
                     header_size=8.4, body_size=8.0,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT, PP_ALIGN.CENTER],
                     cell_highlights=c12_hl)

    # Bottom Left: 21-Complex Cost Spectrum Bar Chart
    add_card(s12, 0.42, 3.68, 7.15, 3.28, title="■ 21개 단지 실사 월 실질주거비 스펙트럼 (최저 24.2만 ~ 최고 123.2만)",
             accent_top=C_BLUE, title_size=10.5)
    spec_bars = [
        ("CX-12 가양 전세 9천 (A)", 242488, "24.2만", C_GREEN),
        ("CX-07 노량진 더써밋 소액 (S)", 331461, "33.1만", C_GREEN),
        ("CX-04 포레나당산 SH (S)", 367435, "36.7만", C_GREEN),
        ("CX-01 당산 효성 버팀목 (S)", 443100, "44.3만", C_BLUE),
        ("CX-19 삼성 마에스트로 소액 (S)", 493261, "49.3만", C_BLUE),
        ("CX-20 선정릉 모아엘가 14A (A)", 516008, "51.6만", C_BLUE),
        ("CX-14 왕십리 청아진 소액 (S)", 632216, "63.2만", C_INDIGO),
        ("CX-21 역삼 푸르지오 월세 (B)", 1136527, "113.7만", C_RED),
        ("CX-15 왕십리 요진 반전세 (B)", 1231993, "123.2만", C_RED),
    ]
    draw_hbar_chart(s12, 0.52, 4.08, 6.92, 2.78, spec_bars, max_val=1300000, label_w=2.35, val_w=0.80, font_pt=8.2)

    # Bottom Right: Grade Summary & Gangnam Policy Caveats
    add_card(s12, 7.75, 3.68, 5.16, 3.28, title="■ 21선 등급 분포 & 강남구 보너스 실무 주의",
             accent_top=C_AMBER, title_size=10.5)
    dist_rows = [
        ["S 최우선 강추", "6곳", "CX-01·04·07·13·14·19"],
        ["A 우수 추천", "8곳", "CX-02·03·08·11·12·16·18·20"],
        ["B 조건부·제약", "5곳", "CX-05·10·15·17·21"],
        ["X 사고 경보", "2곳", "CX-06·09 (민간분 금지)"],
    ]
    dist_hl = {(0, 0): grade_hl("S"), (1, 0): grade_hl("A"), (2, 0): grade_hl("B"), (3, 0): grade_hl("X")}
    add_styled_table(s12, 7.89, 4.10, 4.88, 1.46, ["등급", "단지 수", "해당 단지 ID"], dist_rows,
                     col_widths=[1.35, 0.72, 2.81], header_size=8.2, body_size=8.0,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT], cell_highlights=dist_hl)
    add_rich_bullets(s12, 7.89, 5.66, 4.88, 1.24, [
        ("강남구 #87 이자지원(연 180만): ", "공공임대·버팀목·서울이자 모두 제외 → 시중은행 일반 전세대출 한정"),
        ("강남 STAY.G(역삼동): ", "선릉 근무 직장인은 영등포·관악·강서 거주해도 재직증명서로 무료 가입!"),
    ], size_pt=8.4, space_after_pt=4.0, line_spacing=1.15)

    set_notes(s12,
              "강남 직주근접축 실사(CX-19~21) 및 21개 단지 전체 등급·비용 총람. "
              "강남 일반 오피스텔 대신 당산·가양·왕십리 거주 시 월 57~69만 원을 절감하면서 STAY.G 커뮤니티를 무료 활용할 수 있습니다.\n"
              "출처: https://www.gangnam.go.kr | https://www.i-sh.co.kr | https://soco.seoul.go.kr/youth/main/main.do")

    # =========================================================================
    # SLIDE 13: BIG-3 PUBLIC & POLICY HOUSING (5 TRACKS) & APPLICATION MANUAL
    # =========================================================================
    s13_new = prs.slides.add_slide(blank)
    add_header_footer(s13_new, 13, "12 · 3대 공공주택 & 신청",
                      "3대 공공·정책주택 (매입임대 · 행복주택 · 청년안심) 5트랙 & 실전 신청 매뉴얼",
                      "연봉 4,500만(3순위 120% 적격)이 추첨 열세를 뒤집는 4대 합격 치트키와 A-to-Z 서류·등기·상호전환 절차입니다.",
                      "근거: P14 · APPLICATION_GUIDE.md (신빙성 99/100) · soco.seoul.go.kr (menuNo=400039/400019 · boardId=6253) · SH·LH 공고 원문")

    b3_headers = ["트랙 (기관 · 포털)", "소득·자산·자동차 기준", "임대료 · 최장 거주", "본 프로필(연 4,500만) 합격 전략"]
    b3_rows = [
        ["① 청년 매입임대 (일반)\nLH 청약플러스 · SH 공사", "3순위 본인 120%(457.6만↓)\n자산 2.51억↓ · 차량 4,542만↓", "시세 40~50%\n보 100~200/월 20~45만 · 최장 10년", "LH·SH 동시 지원 가능 · 타지역 전입/청약 가점 확보 · SH 등기우편 서류 필수"],
        ["② 청년 매입임대 (특화)\nLH·SH 위탁운영사", "3순위 120%(457.6만↓)\n자산 2.51억↓ (일부 무차량 규정)", "시세 40~50%\n예: L7-02 780~1,290/21~34만", "★추첨 배제 → 자소서·활동계획서·면접 정성평가로 3순위 단번 역전!"],
        ["③ 행복주택 (청년 계층)\nSH 서울주택도시개발공사", "본인 100%(가산 120% 457.6만↓)\n자산 2.51억↓ · 차량 4,542만↓", "시세 68~72%\n보 4~9천/월 15~35만 · 최장 10년*", "★여의도(영등포)·선릉(강남) 직장 소재지 우선공급 1순위 + SH 6% 전환!"],
        ["④ 청년안심주택 (공공)\nSH 서울주택도시개발공사", "3순위 120%(457.6만↓)\n자산 2.51억↓ · 차량 4,542만↓*", "시세 30~50%\n보 2,600~8,800/월 9~31만 · 10년", "SH 직접임대 보증사고 0% 안전(X단지도 SH 분리) · 연 3~4회 정기+재공급"],
        ["⑤ 청년안심주택 (민간)\nSOCO (1600-3456)", "특공 1순위 100%(381.3만 경계)\n일공 소득무관(서울이자 5천↓)", "특공 75% / 일공 85% (8~10년)\n※ 무이자 0%는 25.7.1 신규종료", "단지별 선착순 공실로 즉시입주 가능 · 일부보증 거부 + HUG 1년 갱신 확인"],
    ]
    b3_hl = {
        (1, 3): (C_GREEN_BG, C_GREEN, True),
        (2, 3): (C_BLUE_SOFT, C_BLUE, True),
        (3, 3): (C_GREEN_BG, C_GREEN, True),
        (4, 2): (C_AMBER_BG, C_AMBER, True),
    }
    add_styled_table(s13_new, 0.42, 1.00, 12.49, 3.30, b3_headers, b3_rows,
                     col_widths=[2.35, 2.75, 2.85, 4.54], header_size=8.6, body_size=8.0,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT],
                     cell_highlights=b3_hl)

    # Bottom Left: Critical 2026 Updates & Car Rule Relaxation
    add_card(s13_new, 0.42, 4.44, 6.12, 2.52, title="★ 2026 최신 규정 정정 & 실전 합격 치트키 (P14)",
             accent_top=C_BLUE, title_size=10.3)
    add_rich_bullets(s13_new, 0.56, 4.86, 5.84, 2.02, [
        ("*청년안심 차량 전면금지 폐지(2023.6): ", "공공·민간 모두 차량·이륜차 4,542만 원 이하 허용! (단 주차장 협소·월 7~16만 유료주차 확인 / LH 특화 L7-02 등 개별 무차량 규정 별도)"),
        ("*행복주택 최장 10년(2024.11 개정): ", "기존 6년→10년 확대 · 영등포구(여의도)·강남구(선릉) 재직증명서로 1순위 우선공급 공략"),
        ("공식 문의처 정정: ", "SOCO 1600-3456 · 안심주택 종합지원센터 02-793-0765 · 다산콜 120 · 건강보험 nhis.or.kr"),
        ("중복 청약 전략: ", "LH 청약플러스 + SH 공사 + SOCO 민간 선착순 공실 3트랙 동시 병행 (계약 전 취소 페널티 없음)"),
    ], size_pt=8.1, space_after_pt=3.0, line_spacing=1.14)

    # Bottom Right: APPLICATION_GUIDE.md Step-by-Step Procedure
    add_card(s13_new, 6.76, 4.44, 6.15, 2.52, title="■ 실전 신청 4대 핵심 프로세스 (APPLICATION_GUIDE.md)",
             accent_top=C_GREEN, title_size=10.3)
    add_rich_bullets(s13_new, 6.90, 4.86, 5.88, 2.02, [
        ("1. 필수 서류 12종 발급 옵션: ", "등본·초본(주소이력 포함·주민번호 뒷자리 공개) · 가족관계(상세) · 건강보험 자격득실/납부(nhis.or.kr) · 소득금액증명원(홈택스)"),
        ("2. SH·LH 등기우편 3철칙: ", "서류대상자 발표 직후 3~5일 내 '발송 소인' 기준 준수 · 주민번호 뒷자리 누락/미서명 시 즉시 탈락"),
        ("3. SH 상호전환 + 버팀목 4단계: ", "① 기본계약서 체결 → ② SH 추가납부고지서·전환확인서로 은행 버팀목 선심사 → ③ 잔금·전환금 완납 → ④ SH 수정계약서 은행 사후 제출"),
        ("4. D-45 대출 & 현금지원: ", "잔금 45~30일 전 기금e든든·하나은행 신청 / 전입 당일 확정일자(익일 0시 대항력) + 홈택스 월세 현금영수증 중복공제 체크 해제"),
    ], size_pt=8.1, space_after_pt=3.0, line_spacing=1.14)

    set_notes(s13_new,
              "3대 공공·정책주택(청년 매입임대·행복주택·청년안심주택) 5트랙 비교 및 APPLICATION_GUIDE.md 핵심 절차.\n"
              "출처: https://soco.seoul.go.kr/youth/main/main.do | https://www.i-sh.co.kr | https://apply.lh.or.kr | https://www.nhis.or.kr")

    # =========================================================================
    # SLIDE 14: SEOUL 25 DISTRICTS COMPLETE AUDIT (25/25)
    # =========================================================================
    s14_new = prs.slides.add_slide(blank)
    add_header_footer(s14_new, 14, "13 · 서울 25개구 전수감사",
                      "서울 25개 전 자치구 전수 감사 (25/25): 통근 · 시세 · 자치구 고유 지원금",
                      "기존 7대 권역(8개 구)을 넘어 서울시 25개 모든 자치구의 통근·전세/월세 시세·자치구 청년 주거정책을 100% 감사했습니다.",
                      "근거: P12 제1장 · 다방여지도 2026.10~11(서울 원룸 월 70만·전세 2.14억) · 한국부동산원 2026.3Q(오피스텔 전세 2.24억·월 96만)")

    # Top 4 Tier KPI Tiles
    t14_kpis = [
        ("Tier S · 핵심 코어 (3구)", "영등포 · 동작 · 성동\n양방향 12~45분 · 7/2/5/9급 핵심", C_GREEN, C_GREEN_BG),
        ("Tier A · 우수 확장 (5구)", "광진 · 강서 · 관악 · 강남 · 서초\n7호선 동부·9급·2호선 직통·신규 광진월세", C_BLUE, C_BLUE_SOFT),
        ("Tier B · 조건부 선택 (10구)", "구로·금천·중랑·송파·강동·동대문·마포·양천·용산·중구\n편측 강세·신규 중구 이사비 6억↓", C_AMBER, C_AMBER_BG),
        ("Tier C · 통근 컷오프 (7구)", "종로·서대문·은평·성북·노원·강북·도봉\n왕복 2~2.5h+ / 서대문 120% 조례 탈락", C_RED, C_RED_BG),
    ]
    tx = 0.42
    for kt, kd, kc, kbg in t14_kpis:
        add_rect(s14_new, tx, 1.00, 2.98, 0.94, fill=kbg, border=kc, border_pt=0.85, rounded=True)
        add_textbox(s14_new, tx + 0.11, 1.04, 2.76, 0.25, kt, size_pt=9.6, bold=True, color=kc)
        add_textbox(s14_new, tx + 0.11, 1.30, 2.76, 0.58, kd, size_pt=7.7, bold=False, color=C_BODY, line_spacing=1.15)
        tx += 3.17

    # Middle Left & Right Split Tables covering ALL 25 districts (13 left + 12 right)
    gu_left_rows = [
        ["영등포 (S)", "O", "여 12~24 / 선 35~46", "월 79만 / 전 2.22억", "#93 만29 중개감면(9,500↓)"],
        ["동작 (S)", "O", "여 12~34 / 선 28~44", "월 65~72 / 전 2.20억", "#89 추첨 월200/이자150(중복X)"],
        ["성동 (S)", "X", "여 38~45 / 선 18~24", "월 75만 / 전 2.15억", "#90 월세240 · #101 이음이사"],
        ["광진 (A)", "O", "여 40~49 / 선 24~31", "월 77만 / 전 2.33억", "★광진형 월세 240만(신규발굴)"],
        ["강서 (A)", "X", "여 17~22 / 선 38~43", "월 73~74 / 전 1.98억", "#99 안심홈 · 9급 버팀목축"],
        ["관악 (A)", "X", "여 30~42 / 선 26~31", "월 60~70 / 전 1.76억", "#91 월세240 · #92 개선20만"],
        ["강남 (A)", "O", "여 26~35 / 선 8~20", "월 97만 / 전 2.54억", "#87 시중이자 180 · STAY.G"],
        ["서초 (A)", "O", "여 20~31 / 선 16~31", "월 77~90 / 전 2.67억", "#88 시중이자 100 · 보디가드"],
        ["구로 (B)", "O", "여 29~45 / 선 34~56", "월 58~68 / 전 1.59억", "안심장비(2.5억↓) · 구디 2호선"],
        ["금천 (B)", "O", "여 30~35 / 선 45~48", "월 83만 / 전 1.82억", "SH·LH G밸리 공공·매입 집중"],
        ["중랑 (B)", "O", "여 53~59 / 선 37~40", "월 68~78 / 전 1.88억", "상봉 SH 382 · 선릉 마지노선"],
        ["송파 (B)", "X", "여 38~48 / 선 14~26", "월 65~74 / 전 2.15억", "26신설 전세피해 50 · 안심4억"],
        ["강동 (B)", "X", "여 40~48 / 선 28~36", "월 65~73 / 전 2.30억", "안심홈 환산 5억↓(서울최고)"],
    ]
    gu_right_rows = [
        ["동대문 (B)", "X", "여 37~42 / 선 25~33", "월 70만 / 전 2.05억", "안심홈 2.5억↓ · 5호선 여의도"],
        ["마포 (B)", "X", "여 14~22 / 선 38~48", "월 75만 / 전 2.24억", "#102 안심장비 · 2호선 직통"],
        ["양천 (B)", "X", "여 18~24 / 선 44~50", "월 74만 / 전 2.02억", "안심홈 3.5억↓ · 5호선 여의도"],
        ["용산 (B)", "X", "여 24~32 / 선 30~38", "월 93만 / 전 2.29억", "안심홈 3억↓ · 월세2위 고시세"],
        ["중구 (B)", "X", "여 28~34 / 선 31~38", "월 68~75 / 전 2.31억", "★내편청년 이사비 40(6억↓!)"],
        ["종로 (C)", "X", "여 28~35 / 선 38~46", "월 65~73 / 전 1.83억", "안심홈 · 신축 소형 공급 희소"],
        ["서대문 (C)", "X", "여 25~33 / 선 44~52", "월 52~65 / 전 1.65억", "27 중개조례(중위120↓ 탈락!)"],
        ["은평 (C)", "X", "여 36~48 / 선 52~64", "월 58~68 / 전 1.70억", "★은평형 월세 120만(선릉 컷)"],
        ["성북 (C)", "X", "여 42~52 / 선 40~49", "월 60~71 / 전 1.75억", "도전숙 · 양방향 40~52분 피로"],
        ["노원 (C)", "O", "여 62~78+ / 선 46~60", "월 46만 / 전 1.22억", "최저시세 · 여의도 D2D 컷오프"],
        ["강북 (C)", "X", "여 55~66 / 선 48~58", "월 59만 / 전 1.23억", "안심꾸러미 · 양방향 50~66분"],
        ["도봉 (C)", "O", "여 76~82 / 선 58~64", "월 48~52 / 전 1.44억", "안심장비 · 왕복 2.5h+ 컷오프"],
    ]
    g14_h = ["자치구(등급)", "7", "YBD / GBD D2D", "2026 시세(원룸)", "자치구 고유 정책·판정"]
    gl_hl = {(0, 0): (C_GREEN_BG, C_GREEN, True), (1, 0): (C_GREEN_BG, C_GREEN, True), (2, 0): (C_GREEN_BG, C_GREEN, True),
             (3, 4): (C_BLUE_SOFT, C_BLUE, True)}
    gr_hl = {(4, 4): (C_BLUE_SOFT, C_BLUE, True), (6, 4): (C_RED_BG, C_RED, True), (7, 4): (C_AMBER_BG, C_AMBER, True),
             (9, 0): (C_RED_BG, C_RED, True), (10, 0): (C_RED_BG, C_RED, True), (11, 0): (C_RED_BG, C_RED, True)}

    add_styled_table(s14_new, 0.42, 2.04, 6.16, 4.18, g14_h, gu_left_rows,
                     col_widths=[1.02, 0.28, 1.38, 1.38, 2.10], header_size=7.6, body_size=7.1,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT],
                     cell_highlights=gl_hl)
    add_styled_table(s14_new, 6.75, 2.04, 6.16, 4.18, g14_h, gu_right_rows,
                     col_widths=[1.02, 0.28, 1.38, 1.38, 2.10], header_size=7.6, body_size=7.1,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT, PP_ALIGN.LEFT],
                     cell_highlights=gr_hl)

    # Bottom Discovery Banner
    add_rect(s14_new, 0.42, 6.32, 12.49, 0.66, fill=C_NAVY, rounded=True)
    add_textbox(s14_new, 0.56, 6.36, 12.20, 0.58,
                "★ 17개 신규 자치구 전수 감사 3대 발굴 + 1대 함정 차단:   ① 광진형 청년월세 240만(중위150%↓·8천/60↓·중복X)   |   "
                "② 중구 내편청년 중개·이사비 40만(임대차 6억↓ — 서울시 2억 초과 전세 시 압승!)   |   ③ 은평형 월세 120만   |   "
                "④ 서대문 2027 중개조례는 중위 120%(307.7만↓)라 월 355만 초과 탈락!",
                size_pt=8.4, bold=True, color=C_WHITE, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.20)

    set_notes(s14_new,
              "서울 25개 전 자치구 전수 감사표(25/25). 7호선 통과 10개 구(구로·금천·영등포·동작·서초·강남·광진·중랑·노원·도봉) 포함 전수 조사 완료.\n"
              "출처: P12 제1장 | https://www.gwangjin.go.kr | https://www.junggu.seoul.kr | https://www.ep.go.kr")

    # =========================================================================
    # SLIDE 15: SEOLLEUNG 0/1-TRANSFER SUBWAY & BUS COMPLETE NETWORK
    # =========================================================================
    s15_new = prs.slides.add_slide(blank)
    add_header_footer(s15_new, 15, "14 · 선릉 0·1환승 교통망",
                      "선릉역(GBD) 0환승·1환승 지하철 & 검증 직통버스 13개 전수 교통망",
                      "2호선(43역)·수인분당선 0환승 축과 서울시 bus.go.kr 실측 선릉 정차 버스 13개를 검증하고, 미경유 오해 노선을 전수 교정했습니다.",
                      "근거: P13 제1장 · 서울시 TOPIS/bus.go.kr · 코레일 수인분당선 시간표 · 테헤란로(23-259/218)·선릉로(23-276/214) 실측")

    # Left: Subway 0-transfer & 1-transfer Matrix
    add_card(s15_new, 0.42, 1.00, 5.75, 4.90, title="■ 선릉역 지하철 0환승 (2대축) & 1회 환승 (서울 25구 100% 연결)",
             accent_top=C_BLUE, title_size=10.2)
    sub_rows = [
        ["0환승\n2호선 본선\n(43역)", "동부: 잠실·구의·건대·성수·왕십리 (5~22분)\n도심·서북: 을지로4·충정로·신촌·합정 (26~44분)\n서남: 서초·사당·신림·구디·당산 (5~37분)"],
        ["0환승\n수인분당선", "북측: 선정릉·강남구청·서울숲·왕십리 (2~11분)\n남측: 한티·도곡·수서·복정 (2~16분)\n⚠ 청량리 직결 평일 ~9회 제한! 복정 2번은 성남!"],
        ["1환승\n7 · 9급행", "7호선(강남구청 2정거장): 광진·동작·신풍·중랑\n9급행(선정릉 1정거장): 당산·노량진·염창·석촌"],
        ["1환승\n5 · 8호선", "5호선(왕십리·을지로4·충정로): 여의도 0환승 꿀축!\n8호선(잠실·복정): 문정·석촌·천호 (남위례~모란 성남)"],
        ["1환승\n3·4·6·1·신림", "3(교대·수서) · 4(사당·동대문) · 6(합정·신당)\n※ GTX-A는 2026 삼성역 미개통(연신내 단축 X)"],
    ]
    sub_hl = {(0, 0): (C_GREEN_BG, C_GREEN, True), (1, 0): (C_GREEN_BG, C_GREEN, True)}
    add_styled_table(s15_new, 0.56, 1.44, 5.47, 4.32, ["구분 · 노선", "선릉 도달 권역 · 소요 · 핵심 실무 단서"], sub_rows,
                     col_widths=[1.18, 4.29], header_size=8.2, body_size=7.9,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.LEFT], cell_highlights=sub_hl)

    # Right: Verified 13 Direct Buses Table
    add_card(s15_new, 6.35, 1.00, 6.56, 4.90, title="■ 선릉역 정류장 진짜 0환승 직통버스 13개 노선 (실측 검증)",
             accent_top=C_GREEN, title_size=10.2)
    bus_rows = [
        ["360", "테헤란", "O", "복정·문정·잠실↔선릉↔노량진·여의도 (★여의도 0환승!)"],
        ["341", "테헤란", "O", "길동·강동·천호·잠실↔선릉 (★강동 유일 주간 직통!)"],
        ["146", "테헤란", "O", "노원·태릉·군자·건대·청담↔선릉 (동북 7호선 대안)"],
        ["740", "테헤란", "O", "DMC·신촌·공덕·삼각지·서초↔선릉 (여의도·고터 X!)"],
        ["472", "선릉로", "O", "개포↔선릉↔한남·을지로·충정로·신촌 (은평 X!)"],
        ["4312", "선릉로", "O", "구 4412 · 가락·헬리오·대치↔선릉↔강남구청·신사"],
        ["333", "테헤란", "편도", "문정·수서→선릉(23-259) 출근만 정차! 퇴근 미경유"],
        ["6411", "선릉로", "회차", "양천 신정·구로·신풍·노량진→선릉 7번 회차"],
        ["3414·3426", "선릉로", "O", "3414 오금·방이·잠실 / 3426 장지·수서↔선릉"],
        ["N13·31·61", "테헤란", "심야", "N13 청량리(유일 직통) · N31 강동 · N61 신림·건대"],
    ]
    bus_hl = {(0, 0): (C_GREEN_BG, C_GREEN, True), (1, 0): (C_GREEN_BG, C_GREEN, True),
              (3, 0): (C_BLUE_SOFT, C_BLUE, True), (6, 2): (C_AMBER_BG, C_AMBER, True)}
    add_styled_table(s15_new, 6.49, 1.44, 6.28, 4.32, ["노선", "축", "방향", "실제 경유 권역 & 팩트 정정 포인트"], bus_rows,
                     col_widths=[0.88, 0.68, 0.56, 4.16], header_size=8.1, body_size=7.6,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT],
                     cell_highlights=bus_hl)

    # Bottom Red Fact-Correction Banner
    add_rect(s15_new, 0.42, 6.02, 12.49, 0.94, fill=C_RED_BG, border=C_RED_BD, border_pt=0.9, rounded=True)
    add_textbox(s15_new, 0.56, 6.08, 12.20, 0.82,
                "[팩트 정정 · 선릉역 미경유 오해 노선 10개]  242 · 3411 · 3412 · 301 · 350 · 401 · 420 · 143 · 3422 · 4319번은 선릉역에 정차하지 않습니다!\n"
                "• 강동 직통은 3411·3412가 아니라 '341번'  |  여의도↔선릉 직통은 740이 아니라 '360번'  |  동대문(답십리·청량리)↔선릉 주간 직통버스 없음(심야 N13만 직통)",
                size_pt=8.7, bold=True, color=C_RED, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.22)

    set_notes(s15_new,
              "선릉역 0·1환승 지하철 및 검증 0환승 직통버스 13개 전수 교통망.\n"
              "출처: P13 제1장 | https://topis.seoul.go.kr | https://bus.go.kr | https://info.korail.com")

    # =========================================================================
    # SLIDE 16: LINE 7 FULL CORRIDOR & NON-SEOUL BORDER TRAPS
    # =========================================================================
    s16_new = prs.slides.add_slide(blank)
    add_header_footer(s16_new, 16, "15 · 7호선 종단 & 비서울 함정",
                      "7호선 전 구간(41역 중 25역) 종단 통근·혼잡 & 광명·성남 비서울 경계 함정",
                      "7호선은 9급행 최혼잡(190%)을 피하면서 강남구청·보라매·군자 환승으로 양방향을 연결하지만, 광명·성남 비서울 경계를 반드시 걸러야 합니다.",
                      "근거: P12 제1-2장·제2장 · P13 제1-1장 · 서울교통공사 7호선 운행시분·혼잡도(2024~2025) · 서울주거포털")

    # Left: Line 7 6-Corridor Matrix + Transfer Overhead
    add_card(s16_new, 0.42, 1.00, 6.72, 5.96, title="■ 7호선 6대 구간 종단 소요시간(순수) · 환승 오버헤드 · 혼잡도",
             accent_top=C_BLUE, title_size=10.3)
    l7c_rows = [
        ["① 구로·금천\n온수·천왕·가산·대림", "22~35분", "28~48분", "대림 2호선 직통 · 가산 출근혼잡 1위(147%)\n천왕 도보 13분 시 선릉 D2D 63~66분 초과"],
        ["② 신풍·보라매\n신대방삼거리", "17~21분", "34~38분", "보라매 신림선→샛강 9분(환승 3분 우수)\n신풍 0분 직결·골드타워 공공 49.7% 황금축"],
        ["③ 동작 중앙\n장승배기·상도·이수", "16~27분", "24~32분", "이수(4→동작 9급 16분 · 선릉 24분) 최강\n숭실대: 보라매↔고터 균형 최상"],
        ["④ 서초·강남\n고터·반포·논현·강남구청", "12~27분", "6~22분", "강남구청→선릉 2정거장 6분 · 고터 9급 12분\n고비용 구간 → 공공·청년안심 한정 진입"],
        ["⑤ 광진 동부\n자양·건대·군자", "32~41분", "16~21분", "군자 5호선 여의도 직통(고터 막장환승 0%)\n건대 2호선 선릉 17분 · 하행 혼잡 142%"],
        ["⑥ 중랑·노원\n사가정·상봉~노원·도봉", "43~68분", "27~50분", "상봉까지 마지노선(여의도 D2D 54~59분)\n★태릉·노원(69~78분+)·도봉 완전 컷오프!"],
    ]
    l7c_hl = {(1, 0): (C_GREEN_BG, C_GREEN, True), (2, 0): (C_GREEN_BG, C_GREEN, True),
              (4, 0): (C_BLUE_SOFT, C_BLUE, True), (5, 3): (C_RED_BG, C_RED, True)}
    add_styled_table(s16_new, 0.56, 1.44, 6.44, 3.88, ["7호선 6대 구간", "여의도", "선릉", "핵심 환승·혼잡·컷오프 판정 (D2D=+10분)"],
                     l7c_rows, col_widths=[1.48, 0.80, 0.80, 3.36], header_size=8.1, body_size=7.6,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT],
                     cell_highlights=l7c_hl)

    add_rect(s16_new, 0.56, 5.44, 6.44, 1.38, fill=C_BLUE_SOFT, border=C_BLUE_BORDER, border_pt=0.8, rounded=True)
    add_textbox(s16_new, 0.68, 5.50, 6.20, 1.26,
                "■ 7호선 핵심 환승역 실측 도보·대기 오버헤드\n"
                "• 고속터미널 (7↔9급): 도보 6~7분(300m+) 막장환승 → 피크 최소 +10~12분 가산\n"
                "• 강남구청 (7↔분당): 도보 3~4분 + 선릉 2정거장 → 도착 후 총 +11분\n"
                "• 보라매 (7↔신림) +3분(우수) · 군자 (7↔5) +3~4분(여의도 직통) · 대림 (7↔2) 고저차 4~6분+",
                size_pt=8.0, bold=False, color=C_NAVY, line_spacing=1.20)

    # Right: Non-Seoul Border Traps (Gwangmyeong & Seongnam)
    add_card(s16_new, 7.32, 1.00, 5.59, 4.02, title="▲ 비서울 함정 ① 7호선 광명시 (철산 · 광명사거리)",
             fill=C_RED_BG, border=C_RED_BD, accent_top=C_RED, title_color=C_RED, title_size=10.0)
    gm_rows = [
        ["서울시 이자지원", "연 최대 400만(2%·8년)", "원천 불가 (광명 60~70만·버팀목 제외)"],
        ["서울시 청년월세", "생애 240만 (중위150↓)", "원천 불가 (국토부 60%↓ 초과 탈락)"],
        ["서울시 이사비", "최대 40만 (2억↓)", "원천 불가 (광명 상시사업 미확인)"],
        ["안심계약 동행", "25구 야간·토요 무료", "광명시 소재 주택 동행 불가"],
        ["기후동행카드", "지하철+서울버스 100%", "지하철만 O / 광명 마을·일반버스 X!"],
        ["중앙 버팀목·HUG", "동등 적격 (전국 공통)", "동등 적격 (유일하게 유지되는 영역)"],
    ]
    gm_hl = {(0, 2): (C_RED_BG, C_RED, True), (1, 2): (C_RED_BG, C_RED, True), (5, 2): (C_GREEN_BG, C_GREEN, True)}
    add_styled_table(s16_new, 7.46, 1.44, 5.31, 2.75, ["혜택 항목", "서울 7호선 10개 구", "경기 광명(철산·광명사거리)"],
                     gm_rows, col_widths=[1.25, 1.75, 2.31], header_size=7.9, body_size=7.4,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT], cell_highlights=gm_hl)
    add_textbox(s16_new, 7.46, 4.26, 5.31, 0.68,
                "▶ 결론: 철산 월세가 월 5~10만 싸 보여도 서울 혜택 상실로 연 최대 330~400만 손실!\n"
                "   (광명 거주 시 기후동행 대신 K-패스 청년 30% / The 경기패스 우회 필수)",
                size_pt=8.0, bold=True, color=C_RED, line_spacing=1.18)

    add_card(s16_new, 7.32, 5.14, 5.59, 1.82, title="▲ 비서울 함정 ② 수인분당 · 8호선 성남·구리 경계",
             fill=C_AMBER_BG, border=C_AMBER_BD, accent_top=C_AMBER, title_color=C_AMBER, title_size=9.8)
    add_rich_bullets(s16_new, 7.46, 5.56, 5.31, 1.32, [
        ("복정역 함정: ", "역사는 송파구 장지동이나 2번 출구 원룸촌(동서울대·복정동)과 다음 역 가천대~모란은 경기도 성남시!"),
        ("8호선 비서울: ", "남위례~모란(성남) 및 장자호수공원~별내(구리·남양주)는 서울시·SH 지원 전액 배제 → 계약 전 지번 '서울특별시' 필수 확인!"),
    ], size_pt=8.1, space_after_pt=3.2, line_spacing=1.16)

    set_notes(s16_new,
              "7호선 6대 구간 종단 실측 및 광명(철산·광명사거리)·성남(복정 2번·가천대~모란) 비서울 경계 함정.\n"
              "출처: P12 제1-2장·제2장 | P13 제1-1장 | https://housing.seoul.go.kr")

    # =========================================================================
    # SLIDE 17: LINE 7 18 REAL COMPLEXES (L7-01 ~ L7-18)
    # =========================================================================
    s17_new = prs.slides.add_slide(blank)
    add_header_footer(s17_new, 17, "16 · 7호선 실제 단지 18선",
                      "7호선 전 구간 전세·월세 실제 단지 18선 (L7-01~L7-18 · S4 / A9 / B5)",
                      "구로·가산부터 신풍·보라매·이수·강남·건대·군자·상봉·노원까지 전세와 월세를 무차별 병렬 수집·1원 검산했습니다.",
                      "근거: P12 제3~4장 (python3 Decimal 1원 검산 · 공용관리비 기준 · 보증사고 0건, L7-13 더포디엄 25.06.25 가입 해소)")

    l7_headers = ["ID · 구간", "실제 단지명 (유형)", "전세(고보증) / 월세(저보증) 핵심 조건", "대표 월 실질비 (RIR)", "핵심 실사 판독 & 등급"]
    l7_rows = [
        ["L7-02 ①금천", "에스키스 가산 (LH 특화 매입)", "1,000/27만 · 최대 1,290/21만 (무대출)", "33.2만 (27.2만)", "S · 보증0원·무차량 필수·면접 역전"],
        ["L7-04 ②신풍", "신풍역 비스타동원 (청년안심)", "특공 100% 1.3억/0 · 30% 4,800/48만", "32.1만 (9.7%)", "S · 2번 0분 직결·버팀목 30.5만"],
        ["L7-06 ②동작", "신대방삼거리 골드타워 (청년안심)", "특공 4,800/31 · 일공 7,800/27 · SH 164", "46.4만 (14.1%)", "S · 공공 49.7% 최상·1분 평지"],
        ["L7-14 ⑤광진", "리마크빌 군자 (KT 청년안심)", "특공 5,900/35 · 일공 7,000/42만", "54.6만 (16.5%)", "S · 여의도 5호선 직통+선릉 21분"],
        ["L7-01 ①구로", "천왕이펜하우스 7 (SH 행복)", "기본 4,500/17 · 6% 증액 6,500/7만", "33.5만 (27.1만)", "A · SH 안전·선릉 D2D 63~66분"],
        ["L7-03 ①금천", "가산 센트럴 푸르지오 (1,454실)", "월 1,000/60 · #03 5,000/35 · 전 1.05억", "67.2만 (#03 46.0)", "A · 전세 KB 90%(1.053억) 엄수"],
        ["L7-07 ③동작", "상도 휴엔하임 (장승배기 1분)", "월 1,000/63 · 협상전세 1.15~1.20억", "71.7만 (전 31.9↓)", "A · 상도역 아닌 장승배기 4번 1분"],
        ["L7-08·09 ③", "이수 스타팰리스 / 브릭스 방배", "스타 8,500/37 · 브릭스 1.57억/44만", "62.6 / 81.3만", "A · 26~27 초신축·브릭스 공공45%"],
        ["L7-10·13 ④⑤", "리스트 강남 / 건대 더포디엄 830", "리스트 8,600/41 · 포디엄 7,600/51만", "65.3 / 76.3만", "A · 포디엄 25.6.25 보증해소 재확인"],
        ["L7-16·17 ⑥", "세이지움 상봉 / 상봉 베스트원", "세이지움 SH 382 · 베스트원 전 1.835억", "32.2 / 42.1만", "A · 동북 마지노선(여의도 53~59분)"],
    ]
    l7_hl = {(i, 4): grade_hl(l7_rows[i][4][0]) for i in range(len(l7_rows))}
    add_styled_table(s17_new, 0.42, 1.00, 8.78, 5.96, l7_headers, l7_rows,
                     col_widths=[1.12, 2.02, 2.26, 1.32, 2.06], header_size=8.0, body_size=7.4,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT],
                     cell_highlights=l7_hl)

    # Right Side: B-Grade Benchmarks (5) & Nowon Cutoff Proof Card
    add_card(s17_new, 9.36, 1.00, 3.55, 3.16, title="■ B등급 조건부·고비용 비교군 (5곳)",
             accent_top=C_AMBER, title_color=C_AMBER, title_size=9.7)
    add_rich_bullets(s17_new, 9.48, 1.42, 3.32, 2.66, [
        ("L7-05 보라매 프리센트(B): ", "26신축 전 2.8억(자본 8천·53.7만) / 월 135만 RIR 44%"),
        ("L7-11 반포센트럴자이 SH(B): ", "59㎡ 2.29억/89.7만(월 141만·3.185억은 버팀목 3억 초과)"),
        ("L7-12 강남구청 SK허브블루(B): ", "0분 직결 · 전 2.8억(자본 8천) / 월 140만 RIR 46.4%"),
        ("L7-15 건대입구역자이엘라(B): ", "복층 전 2.58억(자본 5.8천) / 월 120만 RIR 39%"),
        ("L7-18 해링턴 노원(B): ", "특공 6,500/39(58.7만) — 통근 컷오프 실증!"),
    ], size_pt=7.8, space_after_pt=3.2, line_spacing=1.14)

    add_card(s17_new, 9.36, 4.30, 3.55, 2.66, title="▲ 노원 통근한계 실증 (L7-18 vs L7-14)",
             fill=C_RED_BG, border=C_RED_BD, accent_top=C_RED, title_color=C_RED, title_size=9.5)
    add_textbox(s17_new, 9.48, 4.72, 3.32, 2.16,
                "• 노원역(L7-18): 여의도 D2D 72~78분+ / 선릉 56~60분 (왕복 2시간 30분!)\n"
                "• 충격 비교: 군자(L7-14 · 월 54.6만)보다 노원(58.7만)이 월 +4.2만 더 비싸면서 여의도 편도 +28분·선릉 +25분 손해!\n\n"
                "▶ 결론: 7호선 동북 마지노선은 '상봉역(L7-16·17)'까지! 태릉·노원·도봉은 명확히 컷오프.",
                size_pt=8.0, bold=False, color=C_BODY, line_spacing=1.20)

    set_notes(s17_new,
              "7호선 전 구간 실제 단지 18선(L7-01~L7-18) 실사 요약. S4(L7-02/04/06/14), A9(L7-01/03/07/08/09/10/13/16/17), B5(L7-05/11/12/15/18), X0.\n"
              "출처: P12 제3~4장 | https://soco.seoul.go.kr/youth/main/main.do | https://www.i-sh.co.kr | https://apply.lh.or.kr")

    # =========================================================================
    # SLIDE 18: SEOLLEUNG 0/1-TRANSFER EXTENDED 18 COMPLEXES (SL-01 ~ SL-18)
    # =========================================================================
    s18_new = prs.slides.add_slide(blank)
    add_header_footer(s18_new, 18, "17 · 선릉 확장 18선",
                      "선릉 0·1환승 비7호선 6대 광역권 실제 단지 18선 (SL-01~SL-18 · S5 / A8 / B4 / X1)",
                      "송파·강동·구의/동대문·마포/서대문/은평·용산/중구/성북·양천/구디/서초 18곳의 전세·월세를 실사해 서울 57선을 완결했습니다.",
                      "근거: P13 제3~4장 (python3 Decimal 1원 검산 · 일반 OT #03 보증부월세 1.3% · 서울동부지법 2025타경51068) · *SH 공공분(민간: 용산 38.5·서초 71.8만)")

    sl_headers = ["ID · 광역권", "실제 단지명 (유형)", "전세(고보증) / 월세(저보증) 핵심 조건", "대표 월 실질비 (RIR)", "핵심 실사 판독 & 등급"]
    sl_rows = [
        ["SL-02 ①송파", "문정역 마에스트로 (청년안심)", "SH 8,300/25 · 민간최대 1.37억/15만", "48.2만 (민간 50.1)", "S · 문정 2분·360 0환승(333 편도)"],
        ["SL-04 ②강동", "천호역 효성해링턴 (900세대)", "SH 4,357/19.2 · 특공 5,350/37만", "34.5만 (특 55.0)", "S · 5호선 여의도 0환승·341 직통"],
        ["SL-07 ③광진", "리마크빌 구의 (KT 26신축)", "특공 6,900/40 · 20% 3,500/53만", "61.5만 (18.6%)", "S · 구의 8m·선릉 15분·전부보증"],
        ["SL-08 ③동대문", "장안동 하트리움 (25신축)", "SH 4,200/18 · 특공 9,600/27만", "32.5만 (특 52.7)", "S · 공공 48.9%·5호선 여의도 직통"],
        ["SL-17 ⑥구디", "구디 유벤투스 240 (26신축)", "특공 6,100/25 · 일공 9,500/42만", "44.4만 (13.5%)", "S · 2호선 선릉 24분·전부보증 완료"],
        ["SL-01·06 ①②", "송파푸르지오 / 천호 한강푸르지오", "전 2.0억·1.57억 / #03 5천·60/45만", "47.5 / 37.0만", "A · KB 90% 통과 한정·불통과 시 #03"],
        ["SL-05·09 ②③", "길동생활(567) / 퀸즈W 청량리(26)", "길동 6,500/41 · 퀸즈W 9,200/38만", "60.7 / 65.4만", "A · 25~26 신축 전부보증·분당 9회"],
        ["SL-11·13 ④⑤", "어바니엘 충정로 / 용산 베르디움", "충정로 5,310/32 · 용산 SH 2,600/9", "48.0 / 21.2만*", "A · 양방향 최강·28~29 만료 유의"],
        ["SL-14·18 ⑤⑥", "충무로 엘크루2차 / 서초꽃마을", "충무로 전 1.75억 / 서초 SH 2,500/8", "39.6 / 23.0만*", "A · 중구 6억↓·선릉 7분·29.04만료"],
    ]
    sl_hl = {(i, 4): grade_hl(sl_rows[i][4][0]) for i in range(len(sl_rows))}
    add_styled_table(s18_new, 0.42, 1.00, 8.78, 5.96, sl_headers, sl_rows,
                     col_widths=[1.12, 2.02, 2.26, 1.32, 2.06], header_size=8.0, body_size=7.4,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT],
                     cell_highlights=sl_hl)

    # Right Side: B-Grade (4) + SL-03 X-Alert Card
    add_card(s18_new, 9.36, 1.00, 3.55, 2.86, title="■ B등급 조건부 비교군 (4곳)",
             accent_top=C_AMBER, title_color=C_AMBER, title_size=9.7)
    add_rich_bullets(s18_new, 9.48, 1.42, 3.32, 2.36, [
        ("SL-10 공덕 푸르지오(B): ", "여의도 6분이나 전세가율 92%(KB 2.56억↑)·월세 105만(RIR 34.7%)"),
        ("SL-12 불광 호반(B): ", "977세대 수영장 최상이나 선릉 D2D 50~55분·직통버스 부재"),
        ("SL-15 미아 헤리츠(B): ", "26신축 리츠이나 양방향 42~50분·보증단가 열위"),
        ("SL-16 목동 현대드림(B): ", "여의도 10분이나 2000년식 업무혼재·선릉 46~50분"),
    ], size_pt=7.8, space_after_pt=3.2, line_spacing=1.14)

    add_card(s18_new, 9.36, 4.00, 3.55, 2.96, title="[경보 · X] SL-03 잠실 센트럴파크",
             fill=C_RED_BG, border=C_RED_BD, accent_top=C_RED, title_color=C_RED, title_size=9.7)
    add_textbox(s18_new, 9.48, 4.42, 3.32, 2.46,
                "• 위치: 2호선 잠실새내 4번 3~5분 (선릉 5~7분 최상 입지)\n"
                "• 사고 팩트: 시행사 공사대금 미지급 + HUG 미가입 → 민간 142세대 약 238억 강제경매 (서울동부지법 2025타경51068 · 2차 2027.02.01)\n"
                "• 교훈: 선순위(94%)는 서울시 선지급 구제 중이나 후순위 ~6% 배제!\n"
                "▶ 민간 146세대 100% 금지(X) / SH 71세대(7,700/33만·55.2만)만 안전 분리.",
                size_pt=7.9, bold=False, color=C_BODY, line_spacing=1.18)

    set_notes(s18_new,
              "선릉 0·1환승 확장 18선(SL-01~SL-18) 실사 요약. *표기 SH 공공분 기준(민간: 용산 38.5만, 서초 71.8만).\n"
              "출처: P13 제3~4장 | https://mediahub.seoul.go.kr/archives/2020407 | https://soco.seoul.go.kr/youth/main/main.do")

    # =========================================================================
    # SLIDE 19: INTEGRATED 57-COMPLEX 2-STAGE DECISION TREE
    # =========================================================================
    s19_new = prs.slides.add_slide(blank)
    add_header_footer(s19_new, 19, "18 · 통합 57선 의사결정 트리",
                      "통합 57개 실제 단지 전세 vs 월세 2단 의사결정 트리 (CX 21 + L7 18 + SL 18)",
                      "출근 비중(5:5 · 선릉 · 여의도)과 실보유 총현금(부대현금 100~220만 포함)으로 57개 단지를 10초 만에 압축합니다.",
                      "근거: P11·P12·P13 제5장 통합 매트릭스 · 공용관리비 기준(개별 공과금 평균 +9만·계약 부대현금 100~220만 별도)")

    dt_headers = ["출근 비중 & 실보유 총현금", "Track A: 자력 즉시입주형 (입사 0~3개월 내 확정)", "Track B: 청약 대기형 (SH·LH·청년안심 병행)", "절대 회피 (X 3대 단지)"]
    dt_rows = [
        ["양방향 5:5 균형\n총현금 1,200~3,500만",
         "• 1,200만 월세: L7-03 가산(67.2만) · L7-07 상도(71.7만)\n"
         "• 2,000만 전세(서울이자): SL-14 충무로(1.75억·41.8만) · CX-01 당산(1.9억·47.2만)\n"
         "• 3,700만↑(서울이자 보존): SL-14 버팀목(39.6만) · CX-01 버팀목(44.3만)",
         "• 전세형 1픽: L7-04 신풍 비스타동원 특공(1.3억/0 · 32.1만)\n"
         "• SH·LH: CX-04 포레나(36.7만) · L7-02 에스키스(33.2만 무대출)\n"
         "• 신축특공: SL-17 구디 유벤투스(44.4만) · L7-06 골드타워(46.4만) · SL-11 충정로(48.0만) · L7-14 군자(54.6만)",
         "① CX-06 도림브라보\n   민간 81세대\n   (HUG 갱신거절·경매)"],
        ["선릉(GBD) 7:3~8:2\n총현금 1,500~5,500만",
         "• 1,600만 반전세 #03(1년↓ 가심사): SL-06 천호(57.0만) · SL-01 송파(72.5만)\n"
         "• 2,100~3,900만 전세: L7-17 상봉(1.835억 · 서울 44.4 / 버팀목 42.1만) · SL-06(1.57억 · 37.0만)\n"
         "• 5,200만: SL-01 송파(2.0억 KB≥2.22억 한정 · 버팀목 42.8만)",
         "• SH 대단지: SL-04 천호(34.5만) · SL-08 장안 하트리움(32.5만)\n"
         "• 송파·광진: SL-02 문정 마에스트로(48.2만) · SL-07 리마크빌 구의(61.5만)\n"
         "• 강남·서초: CX-19 삼성(56.1만) · SL-18 서초꽃마을(SH 23.0만)",
         "② CX-09 사당역 코브\n   민간 128세대\n   (104억 강제경매)"],
        ["여의도(YBD) 7:3~8:2\n총현금 1,200~5,500만",
         "• 1,200만 월세: CX-12 가양(500/55 · 62.2만) · L7-03 가산(#03 46.0만)\n"
         "• 2,000~4,200만 전세: CX-12 가양(9천 · 24.2만) · CX-01 당산(1.9억 · 44.3만)\n"
         "• 3,200~5,300만(KB 90% 한정): SL-10 공덕(2.3억·52.7만) · SL-16 목동(2.5억·52.7만)",
         "• 초근접 공공: CX-07 노량진 더써밋 SH(33.1~40.2만) · L7-02 가산 LH(27.2~33.2만)\n"
         "• 용산 랜드마크: SL-13 용산 베르디움(SH 21.2만 / 민간 38.5만 — 경쟁 극심·29.02 만료)",
         "③ SL-03 잠실 센트럴\n   민간 146세대\n   (238억 경매·25타경51068)\n   ※ 3곳 모두 SH만 분리"],
    ]
    dt_hl = {(0, 3): (C_RED_BG, C_RED, True), (1, 3): (C_RED_BG, C_RED, True), (2, 3): (C_RED_BG, C_RED, True)}
    add_styled_table(s19_new, 0.42, 1.00, 12.49, 4.62, dt_headers, dt_rows,
                     col_widths=[1.78, 4.18, 4.42, 2.11], header_size=8.3, body_size=7.6,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.LEFT],
                     cell_highlights=dt_hl)

    # Bottom 5 Field Traps Box
    add_rect(s19_new, 0.42, 5.76, 12.49, 1.20, fill=C_AMBER_BG, border=C_AMBER_BD, border_pt=0.9, rounded=True)
    add_textbox(s19_new, 0.56, 5.82, 12.20, 0.28, "▲ 통합 57선 최종 계약 전 5대 현장 함정 체크박스", size_pt=9.8, bold=True, color=C_AMBER)
    add_textbox(s19_new, 0.56, 6.10, 12.20, 0.80,
                "① 생애 1회 서울이자 보존: 단기 브릿지·6,500만↓ 소액(L7-06·SL-07 저보증 등)은 무대출 또는 버팀목 HF 우선, 1.5~2.0억 본거주에만 서울이자 투입!\n"
                "② 재직 1년 미만 기금(#01·#03) 2,000만 제한 사전 은행 가심사   |   ③ 333번 출근 편도만 정차 · 청량리 수인분당선 평일 ~9회 제한\n"
                "④ 1세대 청년안심(SL-11 28.02 · SL-13 29.02 · SL-18 29.04) 8년 임대의무 만료 유의   |   ⑤ 개별 공과금 월 7~12만 & 계약 부대현금 100~220만 별도",
                size_pt=8.0, bold=False, color=C_BODY, line_spacing=1.22)

    set_notes(s19_new,
              "통합 57개 실제 단지(CX 21 + L7 18 + SL 18) 전세 vs 월세 2단 의사결정 트리.\n"
              "출처: P11 제1장 | P12 제5장 | P13 제5장")

    # =========================================================================
    # SLIDE 20: WEEKEND 4-HOUR OFFLINE IMJANG COURSES (A~G) & 30-ITEM CHECKLIST
    # =========================================================================
    s13 = prs.slides.add_slide(blank)
    add_header_footer(s13, 20, "19 · 오프라인 실전 임장",
                      "최종 후보 2~3곳 주말 반나절(4시간) 임장 코스 (A~G) & 30대 체크리스트",
                      "AI 온라인 실사 57선에서 압축한 최종 2~3개 단지를 권역별 Course A~G(단일 자치구 동행)와 30대 체크리스트로 검증합니다.",
                      "근거: P10 제3~5장 · P12 Course D~E · P13 Course F~G · web/ 오프라인 스코어카드(RF-01~05 + CK-01~25) 1:1 연동")

    # Top: 3 Course Cards (Expanded to summarize Course A~G)
    courses = [
        ("Course A · B · C · 핵심 7권역 (P10·P11)", C_BLUE,
         "• Course A (영등포·강서): 염창(1·2) → 당산 CX-01·02 → 포레나당산\n"
         "• Course B (동작·성동): 노량진 더써밋 → 9급 환승 실측 → 왕십리 CX-13·14\n"
         "• Course C (관악 단일구): 신림 최강타워(도림천) → 서울대입구 BX201\n"
         "※ 토요 안심계약 동행은 단일 자치구(관악·영등포 등)로 묶어 예약!"),
        ("Course D · E · 7호선 종단축 (P12)", C_INDIGO,
         "• Course D (동작 단일구 3곳): 보라매 신림선(3분) → 신대방 L7-06\n"
         "  → 장승배기 L7-07(4번 1분) → 이수 L7-08 (서초 L7-09 별도 분리)\n"
         "• Course E (광진 단일구): 건대입구 5·6번 L7-13·15 → 군자 1번 L7-14\n"
         "  (중랑 상봉 L7-16·17 별도 연장 · L7-13 보증증권 평일 유선 선조회)"),
        ("Course F · G · 선릉 확장축 (P13)", C_GREEN,
         "• Course F (송파·강동 동남): 문정 SL-02·01(360 정류장) → 잠실새내\n"
         "  SL-03 경매 현장 교훈 → 천호 SL-04·06(341·5호선 여의도 동선)\n"
         "• Course G (2·5호선 0환승): 구의 SL-07 → 충무로 SL-14 → 충정로 SL-11\n"
         "  → 구로디지털 SL-17 (기입주 내부 불가 시 평일 08:00 출근 체험 병행)"),
    ]
    cx = 0.42
    for ct, cc, cb in courses:
        add_card(s13, cx, 1.00, 4.02, 2.38, title=ct, accent_top=cc, title_color=cc, title_size=10.0)
        add_textbox(s13, cx + 0.12, 1.44, 3.78, 1.86, cb, size_pt=8.1, bold=False, color=C_BODY, line_spacing=1.20)
        cx += 4.23

    # Bottom Left: 30-Item Scorecard Rules (RF-01~05 + CK-01~25)
    add_card(s13, 0.42, 3.52, 6.42, 3.44, title="★ P10 · 오프라인 탭 7 현장 30대 체크리스트 (RF 5종 + CK 25항목×4점)",
             accent_top=C_RED, title_size=10.4)
    add_rect(s13, 0.56, 3.94, 6.14, 1.32, fill=C_RED_BG, border=C_RED_BD, border_pt=0.8, rounded=True)
    add_textbox(s13, 0.66, 3.99, 5.94, 1.22,
                "[즉시 탈락] 레드플래그 5항목 (1건 체크 시 점수 무관 계약 금지!)\n"
                "• RF-01 [용도·호수] 근생·위반건축물·전입불가·호수 불일치·주거용 미표기\n"
                "• RF-02 [권리·126%] 말소포함 압류/신탁·126%/60%/80% 초과·악성임대인\n"
                "• RF-03 [침수] 도림천·안양천 반지하·차수판 부재  |  RF-04 [중대하자] 광범위 누수·곰팡이\n"
                "• RF-05 [특약거부] 본계약 특약 5종·미납세금 열람·민간 HUG 보증서 제시 거부",
                size_pt=8.0, bold=False, color=C_RED, line_spacing=1.18)

    ck_rows = [
        ["80~100점 (20~25개)", "PASS (합격)", "야간 재점검 + 전세가격 상담 회신 후 3중 방어 가계약"],
        ["68~76점 (17~19개)", "HOLD (협상)", "에어컨 청소·실리콘·도배 등 임대인 수선 특약 조건부"],
        ["64점 이하 (≤16개)", "DROP (탈락)", "시세보다 5~10만 저렴해도 미련 없이 즉시 제외"],
    ]
    ck_hl = {(0, 1): (C_GREEN_BG, C_GREEN, True), (1, 1): (C_AMBER_BG, C_AMBER, True), (2, 1): (C_RED_BG, C_RED, True)}
    add_styled_table(s13, 0.56, 5.36, 6.14, 1.48, ["CK 25항목 점수 (4배수)", "판정", "즉시 실행 액션 (수압·결로·방음·보안·귀갓길)"],
                     ck_rows, col_widths=[1.48, 1.05, 3.61], header_size=8.1, body_size=7.9,
                     col_aligns=[PP_ALIGN.CENTER, PP_ALIGN.CENTER, PP_ALIGN.LEFT], cell_highlights=ck_hl)

    # Bottom Right: Broker 60s Filter + Free Seoul Experts + Sunset Rule
    add_card(s13, 7.02, 3.52, 5.89, 3.44, title="■ 중개사 60초 예약 대본 · 계절별 야간 점검 · 무료 전문가 2종",
             accent_top=C_BLUE, title_size=10.4)
    add_rich_bullets(s13, 7.16, 3.96, 5.62, 2.90, [
        ("목~금 사전 전화 예약: ", "내 4대 조건(입주일·예산·버팀목/HUG·2층↑) 선공유 → 실계약 가능 2~3곳 지번 문자 확보 후 사전 검증·묶음 방문"),
        ("계절별 야간 점검: ", "동절기(11~2월) 채광 15:30 마감 · 야간 17:30~19:00 / 하절기(5~8월) 야간 19:50~21:00 (토요 중개소 17~18시 마감 유의)"),
        ("현장 5대 측정 도구: ", "폰 플래시(싱크대 하부·점검구) · 3m 줄자 · 티슈 2장(환풍기 흡입) · 보조배터리 · 8포인트 동영상 촬영"),
        ("무료 전문가 ① 안심계약(1in.seoul.go.kr): ", "25개 구 주거안심매니저 야간(~20시)·토요 무료 동행 (1~2주 전 단일 자치구 예약·매물 사전확보 필수)"),
        ("무료 전문가 ② 전세가격 상담(housing.seoul.go.kr): ", "한국감정평가사협회 무료 시세 판정 (2영업일 회신 → 목요일 오전 선접수)"),
    ], size_pt=8.4, space_after_pt=4.2, line_spacing=1.16)

    set_notes(s13,
              "주말 4시간 오프라인 임장 Course A~G, 30대 체크리스트(RF-01~05 + CK-01~25), 서울시 무료 전문가 2종.\n"
              "출처: https://1in.seoul.go.kr | https://housing.seoul.go.kr | P10·P12·P13")

    # =========================================================================
    # SLIDE 21: JEONSE FRAUD 0% DEFENSE
    # =========================================================================
    s14 = prs.slides.add_slide(blank)
    add_header_footer(s14, 21, "20 · 전세사기 0% 방어",
                      "전세사기 0% 방어: HUG 게이트 · 가계약 3중 방어 · 본계약 필수 특약 5종",
                      "전세사기피해자법은 2025.5.31 이전 최초 계약 한정 → 2026·2027년 신규 계약자는 '사전 HUG 반환보증'이 유일한 방패입니다.",
                      "근거: P08 · P10~P13 · 주택임대차보호법 §3①(전입 익일 0시 대항력) · 민간임대주택법 §45②/§49③")

    # Top Left: General Officetel / Villa 6 Safety Gates
    add_card(s14, 0.42, 1.00, 6.12, 2.75, title="■ 일반 오피스텔 · 빌라 · 다가구 6대 안전 게이트",
             accent_top=C_BLUE, title_size=10.5)
    add_rich_bullets(s14, 0.56, 1.40, 5.84, 2.28, [
        ("① HUG 담보한도 + 선순위 60%: ", "1순위 KB 하위×90%(미제공 시 기준시가/공시가×126%) AND 선순위 ≤ 주택가×60%"),
        ("② 다가구 80% + 공실 5,500만: ", "5개년 확정일자·1층 상가임대차·전입세대확인서(도로명+지번)로 80% 검증"),
        ("③ 등기부(말소포함)·대장: ", "신탁(원칙 회피)·압류·임차권등기·위반건축물·근생·호수 불일치 0건"),
        ("④ 오피스텔 '주거용·전입 가능': ", "업무용·전입불가 특약 시 대항력(익일 0시)·최우선변제·세액공제 전부 소멸"),
        ("⑤ 임대인 세금 체납 검증: ", "계약 전 국세·지방세 납세증명서 + 보증 1천 초과 개시 전 단독 열람"),
        ("⑥ HF–HUG 미스매치 차단: ", "서울이자(HF) 대출 시 시작 14일 전 HUG 사전한도심사 필수 (다가구·법인·외국인 제외 → 자가검증+특약 ①)"),
    ], size_pt=7.9, space_after_pt=2.2, line_spacing=1.11)

    # Top Right: Private Youth Safe Housing / Registered Landlord 5 Gates + 1st-Gen Expiry
    add_card(s14, 6.76, 1.00, 6.15, 2.75, title="▲ 민간 청년안심주택 · 등록임대 5대 게이트 & 1세대 만료 (CX-06/09 · SL-03)",
             accent_top=C_RED, title_size=10.1, title_color=C_RED)
    add_rich_bullets(s14, 6.90, 1.40, 5.88, 2.28, [
        ("① 일부보증·미가입 동의서 절대 거부: ", "민특법 §49③·⑦상 할인 조건이 붙어도 100% 서명 거부"),
        ("② 1년 갱신 공백 차단 (CX-06 교훈): ", "HUG(1566-9009) 보증서 만기·만료 30일 전 재확인 · 미갱신 시 §45② 해제권"),
        ("③ 계약 직전 등기부·PF·75:25 분담: ", "가압류·신축 PF 확인 · 임차인 25% 분담 (등록임대는 서울시 40만 환급 제외)"),
        ("④ 2026.7.1 부채비율 90% 전환 감시: ", "법인 신용 BB+↓ 시 요율 0.33~0.89% 급등·갱신 거절 전조 점검"),
        ("⑤ 1세대 8년 임대의무 만료 (SL-11/13/18): ", "2028~2029 만료 후 연 5% 상한 해제·의무보증 소멸 가능·우선 분양권 부재(SH 공공 안전 분리)"),
    ], size_pt=7.9, space_after_pt=2.4, line_spacing=1.12)

    # Bottom Left: 3-Layer Pre-Contract Defense
    add_card(s14, 0.42, 3.88, 4.45, 3.08, title="■ 가계약금 송금 전 3중 절대 방어",
             accent_top=C_AMBER, title_size=10.3)
    add_rich_bullets(s14, 0.56, 4.30, 4.18, 1.88, [
        ("1. 소유자 본인 계좌 직송금: ", "등기부 갑구 소유자 성명 100% 일치 계좌만 허용 (중개사·제3자 금지)"),
        ("2. 임대인 본인 직접 동의: ", "중개사 구두 전달 불가 → 임대인 직접 통화 녹취 또는 3줄 반환 문자 답장 캡처"),
        ("3. 대리계약 4종 진위 검증: ", "3개월 내 인감증명서 + 인감 위임장 + 신분증 진위(1382) + 본인 영상통화"),
    ], size_pt=8.3, space_after_pt=4.0, line_spacing=1.15)
    add_rect(s14, 0.56, 6.10, 4.18, 0.76, fill=C_NAVY, rounded=True)
    add_textbox(s14, 0.66, 6.13, 3.98, 0.70,
                "☎ 긴급 검증·상담 핫라인\nHUG 1566-9009 · 전세피해 1533-8119\nSOCO 1600-3456 · 안심센터 02-793-0765",
                size_pt=7.7, bold=True, color=C_WHITE, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.18)

    # Bottom Right: 5 Essential Main-Contract Clauses
    add_card(s14, 5.05, 3.88, 7.86, 3.08, title="■ 본계약서 필수 보호 특약 5종 (1건이라도 거부 시 100% 계약 포기)",
             accent_top=C_GREEN, title_size=10.3)
    c14_rows = [
        ["① 대출·보증 무효 반환", "임차인 귀책 없이 대출·HUG 반환보증 거절 시 계약 무효 및 계약금 전액 즉시 반환"],
        ["② 잔금 익일 권리변동 금지", "잔금 익일 24시까지 근저당·매매 금지 (+ 채권적 한계 보완: 잔금 직전/익일 등기부+접수현황 0건 재열람!)"],
        ["③ 미납세금·4대보험 해제", "잔금 전 국세·지방세(법인 4대보험) 체납 확인·미완납 시 계약 해제 및 계약금 전액 반환 (보증 1천 초과 단독 열람)"],
        ["④ 바지임대인 승계 거부", "임대기간 중 매매 시 14일 전 서면 통지, 양수인 자력 우려 시 지위 승계 거절 및 계약 해지권"],
        ["⑤ 채권양도 금지 배제", "대출·HUG 보증용 반환채권 양도·질권 설정 협조 및 '양도 금지' 문구 효력 배제"],
    ]
    add_styled_table(s14, 5.19, 4.30, 7.58, 2.52, ["특약 구분", "핵심 법적 효력 및 잔금일 실무 병행 수칙"], c14_rows,
                     col_widths=[1.85, 5.73], header_size=8.3, body_size=8.0,
                     col_aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT])

    set_notes(s14,
              "전세사기 0% 방어 체계. 잔금 익일 24시 권리변동 금지 특약은 채권적 효력이므로 잔금 송금 직전 등기부+등기신청사건 처리현황(접수 중 0건) 직접 조회와 당일 전입신고(주임법 §3① 익일 0시 대항력)가 필수입니다.\n"
              "출처: https://www.khug.or.kr/jeonse/ | https://www.iros.go.kr | https://www.eais.go.kr | https://www.renthome.go.kr")

    # =========================================================================
    # SLIDE 22: 5-YEAR WEALTH & LIFE-STAGE PIVOTS (RAISE / JOB / MARRIAGE)
    # =========================================================================
    s15 = prs.slides.add_slide(blank)
    add_header_footer(s15, 22, "21 · 5년 자산·생애변수",
                      "5년 내 집 마련 자산형성 엔진 & 연봉 5천·이직·결혼 미리내집 전환",
                      "주거비를 월 40~50만 원대로 눌러 절감한 현금을 4대 정책·비과세 자산 엔진에 투입하고 3대 생애변수에 선제 대응합니다.",
                      "근거: P05 · P09 · APPLICATION_GUIDE.md · ROADMAP.md §2-3 · 주택도시기금(2026.10.19 시행) · SH 미리내집 공고")

    # Left: 4 Asset Building Engines
    add_card(s15, 0.42, 1.00, 5.95, 5.96, title="■ 입사 1~5년차 4대 자산형성 · 내집마련 엔진 (P5)",
             accent_top=C_BLUE, title_size=10.8)
    engines = [
        ("① 청년주택드림 청약통장 → 드림대출 (최대 3억)", C_BLUE_SOFT, C_BLUE,
         "• 연 7,000만↓(26.10 상향) · 월 25만(연 4.5% · 이자 비과세는 총급여 3,600만↓ 한정 → 4,260만은 일반과세 세후 3.807%·소득공제 120만)\n"
         "• 가입 1년+·납입 1,000만+ 시 드림대출(2.2~3.5%, 본 구간 3.35~3.50% · 미혼 3억/신혼 4억 · LTV 70% · 6억/85㎡↓)"),
        ("② 청년미래적금 3년 (2027 1Q 3차 모집 · 월 50만)", C_GREEN_BG, C_GREEN,
         "• 이자 비과세 + 정부기여금 일반 6% / 중기 29개월 우대형 15%(27 예산 확정)\n"
         "• 3년 만기 예상 약 2,050~2,290만 원 (2030년 청약 계약금 핵심 재원)"),
        ("③ 중기 재직자 우대 저축공제 3년형·5년형 (기업 +20%)", C_BLUE_SOFT, C_INDIGO,
         "• 근로자 월 50만 + 기업 월 10만 + 최고 연 4.5% · 4개 협약은행(IBK기업·하나·KB국민·NH농협)\n"
         "• 3년형(25.9.25 신설) 만기 세전 약 2,298만 → 36개월 만기 직후 이직 안전!"),
        ("④ 서민형 ISA(400만 비과세) + 중기 장기근속 특공", C_AMBER_BG, C_AMBER,
         "• 서민형 ISA(총급여 5천↓): 비과세 400만 + 초과 9.9% 분리과세 (유동성 확보)\n"
         "• 중기 특공(산학인): 합산 5년/동일 3년 · 만 30세(2027) 무주택기간 기산 시작"),
    ]
    ey = 1.46
    for et, ebg, ec, eb in engines:
        add_rect(s15, 0.56, ey, 5.67, 1.24, fill=ebg, border=ec, border_pt=0.7, rounded=True)
        add_textbox(s15, 0.68, ey + 0.05, 5.44, 0.25, et, size_pt=9.4, bold=True, color=ec)
        add_textbox(s15, 0.68, ey + 0.31, 5.44, 0.89, eb, size_pt=7.8, bold=False, color=C_BODY, line_spacing=1.15)
        ey += 1.35

    # Right: 3 Dynamic Life Variables (P9)
    add_card(s15, 6.55, 1.00, 6.36, 5.96, title="■ 입사 1~5년차 3대 생애변수 대응 매트릭스 (P9)",
             accent_top=C_INDIGO, title_size=10.8)

    pivots = [
        ("변수 ① 연봉 5,000만 원 돌파 시 (대출 회수 X!)", C_BLUE,
         [("1차 방어선: ", "비과세 식대 240만 포함 시 연봉 5,240만 원까지 과세 5,000만 이하 방어"),
          ("버팀목 연장: ", "5천 초과해도 회수 없이 연장 가능 — 최고 3.30%+0.30%p(결혼 합산 초과 시 26.10.19~ +0.15%p) · 원금 10% 미상환 시 +0.20%p"),
          ("공공임대 재계약: ", "SH 안심 공공/행복 110~140% 할증 · 민간 일반공급은 소득심사 없이 연 5% 상한 8~10년")]),
        ("변수 ② 중소기업 퇴사 · 대기업/중견 이직", C_AMBER,
         [("이직 타이밍 골든룰: ", "3년 미만 자발 퇴사 시 우대저축 기업지원금 전액 환수(24개월 시 세후 약 277만 손실) → 3년형 36개월 만기 직후 이직!"),
          ("소득세 감면 승계: ", "최초 취업일 5년 연속 카운트(중소→중소 승계, 대기업 경유 후 재취업 잔여 인정)"),
          ("비자발 퇴사 코드 주의: ", "고용보험 코드 23번(회사 사정) 확보 필수 — 코드 26번은 근로자 귀책 환수 함정!")]),
        ("변수 ③ 결혼 → 신혼 · 출산 · 서울시 미리내집", C_GREEN,
         [("맞벌이 7,500만 벽 돌파: ", "신혼 버팀목(합산 7,500만·수도권 2.5억) 초과 시 → 서울시 신혼 이자지원(합산 1.3억·최대 3억·최대 4.5%p) 직행"),
          ("서울시 미리내집(장기전세Ⅱ): ", "맞벌이 180~200%·출산 시 최장 20년 + 10~20% 할인 우선매수권 + 보증금 70/30 분할납부(유예 2.73%)"),
          ("자금 주의: ", "미리내집+서울시 이자지원 중복 불가 → 출산 시 신생아 특례 버팀목(맞벌이 2억·5억↓·2.4억) 결합")]),
    ]
    py = 1.46
    for p_title, p_col, p_bullets in pivots:
        add_rect(s15, 6.69, py, 6.08, 1.72, fill=C_WHITE, border=p_col, border_pt=0.85, rounded=True)
        add_rect(s15, 6.69, py, 0.08, 1.72, fill=p_col)
        add_textbox(s15, 6.86, py + 0.06, 5.82, 0.28, p_title, size_pt=9.8, bold=True, color=p_col)
        add_rich_bullets(s15, 6.86, py + 0.36, 5.82, 1.32, p_bullets, size_pt=8.2, space_after_pt=3.2, line_spacing=1.14)
        py += 1.82

    set_notes(s15,
              "5년 자산형성 엔진(P05)과 3대 생애·경력 변수 대응(P09). "
              "우대저축공제는 3년형(2025.9.25 신설)/5년형 중 선택, 4개 협약은행(IBK기업·하나·KB국민·NH농협)에서 가입합니다.\n"
              "출처: https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020307.jsp | https://www.smes.go.kr/sanhakin | https://www.sbcplan.or.kr")

    # =========================================================================
    # SLIDE 23: IMMEDIATE ACTION CHECKLIST & GITHUB MARKDOWN ARCHIVE
    # =========================================================================
    s16 = prs.slides.add_slide(blank)
    add_header_footer(s16, 23, "22 · 즉시 실행 & 아카이브",
                      "즉시 실행 체크리스트 (입사 첫 주 · 48시간) & GitHub 마크다운 아카이브",
                      "별도 웹 호스팅 없이 GitHub 저장소에서 모든 마크다운 신청 매뉴얼·14대 페르소나·23장 PPTX 원본을 바로 열람할 수 있습니다.",
                      "근거: SWEET_HOME 전체 저장소(APPLICATION_GUIDE · P01~P14 · 111건 원장 · 57개 실제 단지 · 70개 자동 검산 테스트) 2026-12-21 최종본")

    # Top Left: First Week HR 6 Questions
    add_card(s16, 0.42, 1.00, 6.12, 3.32, title="■ 입사 첫 주 HR(인사팀) 필수 확인 6문항",
             accent_top=C_BLUE, title_size=10.8)
    hr_items = [
        ("① 입사일·4대보험 취득일: ", "2026.12.31 이전 취득 확정 여부 (중기 90% 감면 5년 확실화)"),
        ("② 감면 적격 주업종코드: ", "금융·보험·전문서비스·부동산 등 제외 업종 해당 여부 확인"),
        ("③ 비과세 식대 월 20만 분리: ", "급여명세서 식대 분리로 과세 월 355만·연 4,260만 고정"),
        ("④ 법인사택 · 저리 주택대여: ", "사택 비과세·주거보조·주택자금 대여 복지 여부 확인(ε1 폐쇄)"),
        ("⑤ 우대 저축공제 3년형·5년형: ", "기업 월 10만 협약 가능 여부 (4개 은행: IBK·하나·KB·NH)"),
        ("⑥ 첫 만근 직인 급여명세서: ", "발급 시점 확정 → Step 0 수탁은행·하나은행 가심사 돌입"),
    ]
    add_rich_bullets(s16, 0.56, 1.46, 5.84, 2.78, hr_items, size_pt=9.0, space_after_pt=4.5, line_spacing=1.16)

    # Top Right: 48-Hour Action Plan
    add_card(s16, 6.76, 1.00, 6.15, 3.32, title="★ 이번 주 48시간 즉시 실행 액션 5단계",
             accent_top=C_GREEN, title_size=10.8)
    act_items = [
        ("1. 드림청약 가입/전환: ", "기존 청약통장 전환 후 월 25만 자동이체(소득공제 120만 + 세후 3.807%)"),
        ("2. 4대 공식 공고 알림 등록: ", "SH(i-sh.co.kr) · LH 청약플러스 · SOCO(soco.seoul.go.kr) · 서울주거포털"),
        ("3. 통합 57선에서 2~3곳 압축: ", "출근비중·종잣돈별 자력 1픽 + 청약 1픽 확정 (X 3곳 100% 배제)"),
        ("4. 목요일 오전 사전 예약: ", "중개소 1곳·매물 2~3곳 지번 확보 + 안심계약(1in.seoul.go.kr) 단일구 예약"),
        ("5. APPLICATION_GUIDE 대조: ", "12종 서류·등기우편·SH 추가납부고지서·본계약 특약 5종 체크 후 계약"),
    ]
    add_rich_bullets(s16, 6.90, 1.46, 5.88, 2.78, act_items, size_pt=9.0, space_after_pt=4.5, line_spacing=1.16)

    # Bottom Full-Width Dark Navy GitHub Markdown Archive Banner
    add_rect(s16, 0.42, 4.48, 12.49, 2.48, fill=C_NAVY, border=C_BLUE, border_pt=1.2, rounded=True)
    add_textbox(s16, 0.64, 4.62, 12.0, 0.36,
                "■ GitHub에서 바로 읽는 SWEET_HOME 마크다운 아카이브 & 23장 PPTX 원본",
                size_pt=12.0, bold=True, color=RGBColor(147, 197, 253))

    portal_cards = [
        ("[MANUAL] 실전 신청 A-to-Z 매뉴얼", "12종 서류·3대 공공주택·대출·지원금 단계별", "github.com/iamywl/SWEET_HOME\n→ APPLICATION_GUIDE.md ↗", "https://github.com/iamywl/SWEET_HOME/blob/main/APPLICATION_GUIDE.md", RGBColor(16, 185, 129)),
        ("[PERSONAS] 14대 페르소나 & 57개 단지", "P01~P14 (25개 구·7호선·선릉·3대 공공주택)", "github.com/iamywl/SWEET_HOME\n→ personas/README.md ↗", "https://github.com/iamywl/SWEET_HOME/blob/main/personas/README.md", RGBColor(59, 130, 246)),
        ("[ARCHIVE] GitHub 전체 저장소 & 23장 PPTX", "111건 증명서 · 23장 PPTX · 70개 검산 테스트", "https://github.com/iamywl/SWEET_HOME ↗", "https://github.com/iamywl/SWEET_HOME", RGBColor(245, 158, 11)),
    ]
    pcx = 0.64
    for pt, pd, plabel, purl, pac in portal_cards:
        add_rect(s16, pcx, 5.10, 3.86, 1.34, fill=C_NAVY_2, border=RGBColor(71, 85, 105), border_pt=0.9, rounded=True)
        add_rect(s16, pcx + 0.04, 5.12, 3.78, 0.05, fill=pac)
        add_textbox(s16, pcx + 0.14, 5.22, 3.58, 0.28, pt, size_pt=10.0, bold=True, color=C_WHITE)
        add_textbox(s16, pcx + 0.14, 5.52, 3.58, 0.30, pd, size_pt=8.3, bold=False, color=C_LIGHT_TEXT)
        add_textbox(s16, pcx + 0.14, 5.88, 3.58, 0.48, plabel, size_pt=8.2, bold=True, color=RGBColor(147, 197, 253), hyperlink_url=purl, line_spacing=1.18)
        pcx += 4.08

    add_textbox(s16, 0.64, 6.54, 12.0, 0.32,
                "※ 본 브리핑의 법령·금리·공고 기준은 2026-12-21 검증 완료판이며, 최종 계약·대출 전 반드시 수탁은행 사전 가심사와 당해 회차 공식 공고문 원문을 재확인하세요.",
                size_pt=8.4, bold=False, color=RGBColor(148, 163, 184))

    set_notes(s16,
              "최종 실행 체크리스트 및 GitHub 마크다운 아카이브 안내.\n"
              "실전 신청 매뉴얼: https://github.com/iamywl/SWEET_HOME/blob/main/APPLICATION_GUIDE.md\n"
              "14대 페르소나: https://github.com/iamywl/SWEET_HOME/blob/main/personas/README.md\n"
              "GitHub 원본 저장소: https://github.com/iamywl/SWEET_HOME")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(output_path))
    print(f"Generated {len(prs.slides)} slides -> {output_path} ({output_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    repo_root = Path(__file__).resolve().parent.parent
    out = repo_root / "ppt" / "SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx"
    build_presentation(out)
