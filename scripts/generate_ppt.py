#!/usr/bin/env python3
"""生成产品方案介绍PPT — 景区导览服务AI数字人"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
import datetime

# ── 全局设计常量 ──────────────────────────────────
GOLD      = RGBColor(0xC9, 0xA9, 0x6E)
GOLD_LIGHT = RGBColor(0xE0, 0xC7, 0x8A)
BG_DARK    = RGBColor(0x0A, 0x0E, 0x27)
BG_CARD    = RGBColor(0x13, 0x18, 0x40)
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
LIGHT_TEXT  = RGBColor(0xCC, 0xCC, 0xCC)
DARK_TEXT   = RGBColor(0x1A, 0x1A, 0x2E)
RED_ACCENT = RGBColor(0xE8, 0x4D, 0x4D)
GREEN_ACCENT = RGBColor(0x4E, 0xC9, 0x8A)

prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
W = prs.slide_width
H = prs.slide_height


# ── 工具函数 ────────────────────────────────────
def set_slide_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color

def add_rect(slide, left, top, width, height, fill_color=None, border_color=None, radius=None):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                                    left, top, width, height)
    shape.line.fill.background()
    if fill_color:
        shape.fill.solid()
        shape.fill.fore_color.rgb = fill_color
    if border_color:
        shape.line.color.rgb = border_color
        shape.line.width = Pt(1)
    else:
        shape.line.fill.background()
    return shape

def add_textbox(slide, left, top, width, height, text, font_size=18,
                color=WHITE, bold=False, align=PP_ALIGN.LEFT, font_name="Microsoft YaHei"):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = font_name
    p.alignment = align
    # Set East Asian font
    for run in p.runs:
        rPr = run._r.get_or_add_rPr()
        rPr.set(qn('a:eaTypeface'), font_name)
    return tb

def add_paragraph(tf, text, font_size=14, color=WHITE, bold=False, align=PP_ALIGN.LEFT,
                  space_before=Pt(4), space_after=Pt(2), font_name="Microsoft YaHei"):
    p = tf.add_paragraph()
    p.text = text
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = font_name
    p.alignment = align
    p.space_before = space_before
    p.space_after = space_after
    for run in p.runs:
        rPr = run._r.get_or_add_rPr()
        rPr.set(qn('a:eaTypeface'), font_name)
    return p

def add_decor_line(slide, left, top, width, color=GOLD, height=Pt(3)):
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    line.fill.solid()
    line.fill.fore_color.rgb = color
    line.line.fill.background()
    return line

def add_card(slide, left, top, width, height, title, body_lines, title_size=14, body_size=11, icon=""):
    card = add_rect(slide, left, top, width, height, fill_color=BG_CARD, radius=Inches(0.1))
    card.line.color.rgb = GOLD
    card.line.width = Pt(0.5)
    tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.15),
                                   width - Inches(0.4), height - Inches(0.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = f"{icon} {title}" if icon else title
    p.font.size = Pt(title_size)
    p.font.color.rgb = GOLD
    p.font.bold = True
    p.font.name = "Microsoft YaHei"
    for line in body_lines:
        add_paragraph(tf, line, font_size=body_size, color=LIGHT_TEXT, space_before=Pt(3))
    return card


# ── 幻灯片 1: 封面 ─────────────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])  # blank
set_slide_bg(slide, BG_DARK)

# 装饰线顶部
add_decor_line(slide, Inches(2), Inches(1.2), Inches(9.333), GOLD, Pt(4))
add_decor_line(slide, Inches(2), Inches(1.3), Inches(9.333), GOLD_LIGHT, Pt(2))

# 主标题
add_textbox(slide, Inches(2), Inches(1.6), Inches(9.333), Inches(1.2),
            "景区导览服务AI数字人", font_size=48, color=GOLD, bold=True, align=PP_ALIGN.CENTER)

# 副标题
add_textbox(slide, Inches(2), Inches(2.7), Inches(9.333), Inches(0.6),
            "AI-Powered Digital Tour Guide for Scenic Spots", font_size=20, color=GOLD_LIGHT, align=PP_ALIGN.CENTER)

# 方案介绍
add_textbox(slide, Inches(2), Inches(3.6), Inches(9.333), Inches(0.5),
            "产品方案介绍", font_size=28, color=WHITE, bold=True, align=PP_ALIGN.CENTER)

# 底部装饰线
add_decor_line(slide, Inches(5), Inches(4.5), Inches(3.333), GOLD_LIGHT, Pt(2))
add_decor_line(slide, Inches(5), Inches(4.6), Inches(3.333), GOLD, Pt(3))

# 底部信息
add_textbox(slide, Inches(2), Inches(5.2), Inches(9.333), Inches(0.4),
            "基于RAG + 大语言模型 + 多模态交互技术", font_size=16, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)
add_textbox(slide, Inches(2), Inches(5.7), Inches(9.333), Inches(0.4),
            "示范景区：无锡灵山胜境（5A级）", font_size=14, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)
add_textbox(slide, Inches(2), Inches(6.3), Inches(9.333), Inches(0.4),
            datetime.date.today().strftime("%Y年%m月"), font_size=14, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)


# ── 幻灯片 2: 目录 ─────────────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.4), Inches(4), Inches(0.7),
            "CONTENTS", font_size=14, color=GOLD_LIGHT, align=PP_ALIGN.LEFT)
add_textbox(slide, Inches(0.8), Inches(0.7), Inches(4), Inches(0.7),
            "目  录", font_size=32, color=GOLD, bold=True, align=PP_ALIGN.LEFT)
add_decor_line(slide, Inches(0.8), Inches(1.3), Inches(1.5), GOLD, Pt(3))

items = [
    ("01", "需求场景分析", "行业痛点 · 用户画像 · 市场需求"),
    ("02", "整体方案设计", "系统架构 · 功能模块 · 数据流设计"),
    ("03", "核心技术与模型", "RAG管道 · 大语言模型 · 数字人引擎"),
    ("04", "创新要点", "技术创新 · 体验创新 · 场景创新"),
    ("05", "产品展示", "游客端 · 管理端 · 核心界面演示"),
    ("06", "测试数据", "性能指标 · 准确率测试 · 用户满意度"),
    ("07", "团队介绍", "团队构成 · 分工协作 · 技术积累"),
]

for i, (num, title, desc) in enumerate(items):
    row = i // 2
    col = i % 2
    left = Inches(0.8 + col * 3.8)
    top = Inches(1.8 + row * 1.35)
    add_decor_line(slide, left, top, Inches(0.5), GOLD, Pt(3))
    add_textbox(slide, left, top + Inches(0.05), Inches(0.7), Inches(0.45),
                num, font_size=28, color=GOLD, bold=True)
    add_textbox(slide, left + Inches(0.7), top + Inches(0.05), Inches(2.8), Inches(0.3),
                title, font_size=20, color=WHITE, bold=True)
    add_textbox(slide, left + Inches(0.7), top + Inches(0.4), Inches(2.8), Inches(0.3),
                desc, font_size=11, color=LIGHT_TEXT)

# ── 幻灯片 3: 需求场景分析 — 行业痛点 ────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "01 需求场景分析", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "行业痛点与市场机遇", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

pain_points = [
    ("📋", "信息更新滞后", "纸质地图和固定解说牌\n内容更新周期长，无法\n实时反映景区变化"),
    ("👥", "服务覆盖有限", "人工导游数量有限，\n旺季供不应求，游客\n体验下降明显"),
    ("📱", "交互体验单一", "现有语音导览机功能\n单一，缺乏个性化推荐\n和自然语言交互能力"),
    ("📊", "运营数据缺失", "景区管理者缺乏游客\n行为数据，难以进行\n精准运营决策"),
]

for i, (icon, title, desc) in enumerate(pain_points):
    left = Inches(0.8 + i * 3.1)
    top = Inches(1.5)
    add_card(slide, left, top, Inches(2.8), Inches(2.6), title,
             desc.strip().split("\n"), title_size=15, body_size=11, icon=icon)

# 市场背景
add_textbox(slide, Inches(0.8), Inches(4.4), Inches(12), Inches(0.4),
            "市场背景", font_size=20, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(4.85), Inches(1.2), GOLD, Pt(2))

market_info = [
    "● 文旅产业数字化转型加速，2025年中国智慧旅游市场规模预计突破 8000 亿元",
    "● 国家文旅部《“十四五”文化和旅游发展规划》明确提出推进智慧旅游建设",
    "● 5A级景区年接待游客超百万，智能化导览服务渗透率不足 15%，市场空间巨大",
    "● 大语言模型技术成熟，为景区导览提供了全新的交互范式和技术支撑",
]

tb = slide.shapes.add_textbox(Inches(0.8), Inches(5.1), Inches(11.5), Inches(2.0))
tf = tb.text_frame
tf.word_wrap = True
for j, line in enumerate(market_info):
    if j == 0:
        p = tf.paragraphs[0]
    else:
        p = tf.add_paragraph()
    p.text = line
    p.font.size = Pt(13)
    p.font.color.rgb = (WHITE if "8000" in line else LIGHT_TEXT)
    p.font.name = "Microsoft YaHei"
    p.space_after = Pt(6)


# ── 幻灯片 4: 整体方案设计 — 系统架构 ──────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "02 整体方案设计", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "系统架构设计", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

# 架构层
layers = [
    ("用户层 Clients", "游客端 Vue 3 H5/移动端优先  ·  管理端 Vue 3 桌面管理后台\nHTTP/REST + SSE (Streaming)", GOLD),
    ("服务层 Express.js", "API路由层 (auth/spots/chat/routes/admin/feedback/recommend)\n中间件 (JWT Auth + RBAC / CORS / Multer / 错误处理)", GOLD_LIGHT),
    ("业务层 Services", "RAG Pipeline (检索+重排+生成)  ·  LLM Service (讯飞星火WebSocket)\nAnalytics (数据分析)  ·  Digital Human Engine (SVG状态机)", RGBColor(0x7E, 0xC8, 0xE3)),
    ("数据层 Data", "SQLite (sql.js WASM) 13张表 + FTS5全文索引  ·  文件存储 (文档+分析数据)", RGBColor(0x8B, 0xB8, 0x8F)),
    ("基础设施", "讯飞星火大模型 (Spark v3.5)  ·  Web Speech API (ASR+TTS)  ·  Docker部署", RGBColor(0xC9, 0x9E, 0xAB)),
]

for i, (layer_name, desc, color) in enumerate(layers):
    top = Inches(1.4 + i * 1.15)
    # 层标签
    label = add_rect(slide, Inches(0.8), top, Inches(2.3), Inches(0.9), fill_color=color, radius=Inches(0.08))
    add_textbox(slide, Inches(0.9), top + Inches(0.15), Inches(2.1), Inches(0.6),
                layer_name, font_size=13, color=(WHITE if i < 2 else DARK_TEXT), bold=True, align=PP_ALIGN.CENTER)
    # 层内容
    add_rect(slide, Inches(3.3), top, Inches(9.2), Inches(0.9), fill_color=BG_CARD, border_color=color, radius=Inches(0.08))
    tb = slide.shapes.add_textbox(Inches(3.5), top + Inches(0.08), Inches(8.5), Inches(0.75))
    tf = tb.text_frame
    tf.word_wrap = True
    lines = desc.split("\n")
    for k, line in enumerate(lines):
        if k == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(11)
        p.font.color.rgb = LIGHT_TEXT
        p.font.name = "Microsoft YaHei"
    # 箭头
    if i < len(layers) - 1:
        add_textbox(slide, Inches(1.7), top + Inches(0.9), Inches(0.5), Inches(0.3),
                    "▼", font_size=12, color=GOLD_LIGHT, align=PP_ALIGN.CENTER)

# ── 幻灯片 5: 整体方案设计 — 功能模块 ──────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "02 整体方案设计", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "功能模块设计", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

# 游客端
add_textbox(slide, Inches(0.8), Inches(1.4), Inches(5.5), Inches(0.5),
            "🎯  游客端功能", font_size=18, color=GOLD, bold=True)

tourist_items = [
    ("用户认证", "注册/登录 JWT Token\n个人偏好设置 7种标签\n个人中心查看"),
    ("AI智能对话", "文字输入 + SSE流式回复\n语音输入 (浏览器ASR)\n语音播报 (浏览器TTS)\n多轮对话 + 历史记录"),
    ("数字人形象", "SVG 2D动漫风格\n状态机 6种状态\n嘴型动画 + TTS同步"),
    ("景点导览", "21个景点 搜索筛选\n基本信息/建筑特色\n文化内涵/游览攻略"),
    ("路线推荐", "4种主题路线\n个性化推荐\n路线卡片展示"),
    ("反馈评价", "满意度评分 1-5星\n可选评论文字\n数据驱动优化"),
]

for i, (title, desc) in enumerate(tourist_items):
    row = i // 3
    col = i % 3
    left = Inches(0.8 + col * 3.9)
    top = Inches(2.0 + row * 1.7)
    add_card(slide, left, top, Inches(3.6), Inches(1.5), title,
             desc.split("\n"), title_size=13, body_size=10)

# 管理端（右半部分）
add_textbox(slide, Inches(0.8), Inches(5.5), Inches(5.5), Inches(0.5),
            "🛠  管理端功能", font_size=18, color=GOLD, bold=True)

admin_items = [
    ("数据看板", "运营统计卡片\n7种图表分析\n14万条数据支撑"),
    ("知识库管理", "文档上传自动索引\n.docx/.txt/.md\n重新索引 + 删除"),
    ("数字人配置", "外观/语音/个性\n名称/服装/语速\n欢迎语/回复风格"),
    ("游客舆情", "满意度趋势分析\n交互日志查看\nCSV数据导出"),
]

for i, (title, desc) in enumerate(admin_items):
    left = Inches(0.8 + i * 3.2)
    top = Inches(6.0)
    add_card(slide, left, top, Inches(2.9), Inches(1.3), title,
             desc.split("\n"), title_size=13, body_size=10)


# ── 幻灯片 6: 数据流设计 ──────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "02 整体方案设计", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "RAG 数据流与语音流程", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

# RAG流程
add_textbox(slide, Inches(0.8), Inches(1.4), Inches(5.5), Inches(0.4),
            "RAG 问答流程", font_size=20, color=GOLD, bold=True)

rag_steps = [
    ("用户输入", "文本/语音"),
    ("意图识别", "分类+提取"),
    ("混合检索", "3级策略"),
    ("结果重排", "Top-3片段"),
    ("LLM生成", "星火 v3.5"),
    ("SSE流式返回", "TTS播报"),
]

for i, (step, note) in enumerate(rag_steps):
    left = Inches(0.8 + i * 2.1)
    top = Inches(2.0)
    box = add_rect(slide, left, top, Inches(1.8), Inches(0.9), fill_color=BG_CARD, border_color=GOLD, radius=Inches(0.08))
    add_textbox(slide, left, top + Inches(0.1), Inches(1.8), Inches(0.35),
                step, font_size=14, color=GOLD, bold=True, align=PP_ALIGN.CENTER)
    add_textbox(slide, left, top + Inches(0.5), Inches(1.8), Inches(0.3),
                note, font_size=10, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)
    if i < len(rag_steps) - 1:
        add_textbox(slide, left + Inches(1.85), top + Inches(0.25), Inches(0.25), Inches(0.4),
                    "→", font_size=20, color=GOLD_LIGHT, align=PP_ALIGN.CENTER)

# 检索策略详解
add_textbox(slide, Inches(0.8), Inches(3.2), Inches(12), Inches(0.4),
            "混合检索策略（三级）", font_size=18, color=GOLD_LIGHT, bold=True)

level_data = [
    ("Level 1", "直接景点匹配 (score=100)", "识别查询中景点名称 → 查询spots表 → 匹配knowledge_chunks"),
    ("Level 2", "字符 N-gram 重叠评分 (2/3/4-gram)", "计算查询与片段n-gram重叠率 → 加权评分 → 阈值过滤"),
    ("Level 3", "关键词搜索", "提取查询关键词 → 匹配spots表字段 → 合并去重排序"),
]

for i, (level, title, desc) in enumerate(level_data):
    top = Inches(3.8 + i * 0.65)
    add_textbox(slide, Inches(1.0), top, Inches(1.2), Inches(0.3),
                level, font_size=12, color=GOLD, bold=True)
    add_textbox(slide, Inches(2.2), top, Inches(4.5), Inches(0.3),
                title, font_size=12, color=WHITE, bold=True)
    add_textbox(slide, Inches(6.8), top, Inches(5.5), Inches(0.3),
                desc, font_size=11, color=LIGHT_TEXT)

# 语音流程
add_textbox(slide, Inches(0.8), Inches(5.8), Inches(5.5), Inches(0.4),
            "语音交互流程", font_size=20, color=GOLD, bold=True)

voice_steps = [
    ("🎤 输入", "麦克风 →\nWeb Speech API\n(ASR)→ 实时文本"),
    ("🤖 处理", "文本 →\nRAG 管道 →\nLLM 生成"),
    ("🔊 输出", "文本 →\nSpeechSynthesis\n(TTS) → 播报"),
    ("👄 同步", "onboundary\n→ 嘴型动画\n→ 6种嘴型循环"),
]

for i, (icon_title, desc) in enumerate(voice_steps):
    left = Inches(0.8 + i * 3.2)
    top = Inches(6.3)
    add_card(slide, left, top, Inches(2.9), Inches(1.0), icon_title,
             desc.split("\n"), title_size=13, body_size=10)


# ── 幻灯片 7: 核心技术与模型 ──────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "03 核心技术与模型", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "技术栈与模型方案", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

# 技术栈表
add_textbox(slide, Inches(0.8), Inches(1.4), Inches(12), Inches(0.4),
            "技术选型总览", font_size=18, color=GOLD_LIGHT, bold=True)

tech_data = [
    ("前端框架", "Vue 3 Composition API", "生态成熟，响应式系统优秀"),
    ("构建工具", "Vite 8", "极速冷启动，HMR热更新"),
    ("状态管理", "Pinia 3.0", "TS友好，模块化设计"),
    ("图表", "ECharts 5", "中文生态最佳，高度可定制"),
    ("后端框架", "Express.js 4.22", "轻量灵活，中间件生态丰富"),
    ("数据库", "sql.js (SQLite WASM)", "零安装零配置，内存数据库"),
    ("大模型", "讯飞星火 Spark v3.5", "中文理解强，WebSocket流式"),
    ("语音ASR", "Web Speech API", "浏览器原生，无需部署"),
    ("语音TTS", "SpeechSynthesis API", "低延迟，中文自然"),
    ("数字人", "SVG + CSS Animation", "矢量无损缩放，移动端兼容"),
]

for i, (tech, choice, reason) in enumerate(tech_data):
    row = i // 2
    col = i % 2
    left = Inches(0.8 + col * 6.2)
    top = Inches(1.9 + row * 0.52)
    add_textbox(slide, left, top, Inches(1.5), Inches(0.3),
                tech, font_size=11, color=GOLD, bold=True)
    add_textbox(slide, left + Inches(1.5), top, Inches(3.2), Inches(0.3),
                choice, font_size=11, color=WHITE, bold=True)
    add_textbox(slide, left + Inches(4.7), top, Inches(2.0), Inches(0.3),
                reason, font_size=10, color=LIGHT_TEXT)

# RAG 模型核心参数
add_textbox(slide, Inches(0.8), Inches(4.8), Inches(12), Inches(0.4),
            "RAG 管道核心参数", font_size=18, color=GOLD_LIGHT, bold=True)

rag_params = [
    ("chunk_size", "500字符", "文本切分粒度"),
    ("chunk_overlap", "50字符", "片段重叠量"),
    ("topK", "8", "初检候选项数"),
    ("finalTopK", "3", "LLM注入片段数"),
    ("temperature", "0.7", "大模型温度"),
    ("max_tokens", "256", "最大回复长度"),
]

for i, (param, value, desc) in enumerate(rag_params):
    left = Inches(0.8 + i * 2.1)
    top = Inches(5.3)
    add_rect(slide, left, top, Inches(1.9), Inches(0.9), fill_color=BG_CARD, border_color=GOLD, radius=Inches(0.08))
    add_textbox(slide, left, top + Inches(0.05), Inches(1.9), Inches(0.25),
                param, font_size=10, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)
    add_textbox(slide, left, top + Inches(0.3), Inches(1.9), Inches(0.3),
                value, font_size=16, color=GOLD, bold=True, align=PP_ALIGN.CENTER)
    add_textbox(slide, left, top + Inches(0.6), Inches(1.9), Inches(0.25),
                desc, font_size=9, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)

# 数字人状态机
add_textbox(slide, Inches(0.8), Inches(6.4), Inches(12), Inches(0.4),
            "数字人状态机：IDLE ↔ LISTENING ↔ THINKING ↔ SPEAKING (6种嘴型循环) ↔ GREETING",
            font_size=12, color=LIGHT_TEXT)


# ── 幻灯片 8: 创新要点 ────────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "04 创新要点", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "技术创新 · 体验创新 · 场景创新", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

innovations = [
    ("技术创新", GOLD, [
        ("三级混合检索RAG管道",
         "独创「景点匹配 + N-gram重叠 + 关键词搜索」三级混合检索策略，"
         "解决中文复合查询的召回难题，事实准确率超过90%"),
        ("零依赖嵌入式数据库",
         "采用SQLite WASM编译为sql.js，实现零安装、零配置、单文件存储，"
         "32MB即可承载13张表+FTS5全文索引，前端离线可用"),
        ("浏览器原生多模态交互",
         "基于Web Speech API实现语音ASR+TTS，无需部署额外语音服务；"
         "SVG+CSS Animation驱动数字人状态机动画"),
    ]),
    ("体验创新", GOLD_LIGHT, [
        ("语音驱动数字人嘴型同步",
         "TTS onboundary事件驱动6种嘴型状态循环切换，120ms间隔实时同步，"
         "打造类真人的数字人对话体验"),
        ("端到端智能导览闭环",
         "「语音输入→意图理解→知识检索→LLM生成→语音播报→满意反馈」全链路闭环，"
         "用户无需手动操作，沉浸式导览体验"),
    ]),
    ("场景创新", RGBColor(0x7E, 0xC8, 0xE3), [
        ("灵山佛教文化数字化",
         "以无锡灵山胜境（5A级）为示范，将佛教建筑、艺术品、历史文化等抽象知识"
         "转化为可交互的AI对话体验，降低文化理解门槛"),
        ("管理者数据驱动运营",
         "基于14万条真实游客数据，提供游客画像分析、满意度趋势、热点问题Top10等"
         "数据看板，为景区运营决策提供量化依据"),
    ]),
]

y = Inches(1.5)
for cat_title, cat_color, items in innovations:
    add_textbox(slide, Inches(0.8), y, Inches(3), Inches(0.4),
                f"✦ {cat_title}", font_size=18, color=cat_color, bold=True)
    y += Inches(0.45)
    for item_title, item_desc in items:
        tb = slide.shapes.add_textbox(Inches(1.2), y, Inches(11.5), Inches(0.85))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = f"▶ {item_title}"
        p.font.size = Pt(14)
        p.font.color.rgb = WHITE
        p.font.bold = True
        p.font.name = "Microsoft YaHei"
        add_paragraph(tf, item_desc, font_size=11, color=LIGHT_TEXT, space_before=Pt(2))
        y += Inches(0.9)


# ── 幻灯片 9: 产品展示 — 游客端 ───────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "05 产品展示", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "游客端界面展示", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

# 页面卡片
tourist_pages = [
    ("首页 Hero", "● 景区主题大屏\n● 功能特性卡片\n● 智能问答入口\n● 路线推荐入口\n● 用户登录/注册入口"),
    ("AI智能对话", "● 三栏布局设计\n● 数字人形象展示\n● 对话流式输出\n● 语音输入/播报\n● 快捷问题推荐\n● 历史会话管理"),
    ("景点导览", "● 21个景点分类\n● 搜索与区域筛选\n● 景点详情卡片\n● 文化内涵展示\n● 游览攻略指引"),
    ("路线推荐", "● 4种主题路线\n● 历史文化/自然\n  风光/全景/亲子\n● 途经景点标签\n● 预计时长展示\n● 偏好个性化推荐"),
    ("个人中心", "● 个人信息展示\n● 7种兴趣偏好\n● 偏好影响推荐\n● 历史记录查看"),
]

for i, (title, desc) in enumerate(tourist_pages):
    left = Inches(0.8 + i * 2.45)
    top = Inches(1.4)
    box = add_rect(slide, left, top, Inches(2.25), Inches(2.8), fill_color=BG_CARD, border_color=GOLD, radius=Inches(0.1))
    add_decor_line(slide, left + Inches(0.2), top + Inches(0.15), Inches(0.4), GOLD, Pt(3))
    add_textbox(slide, left + Inches(0.2), top + Inches(0.25), Inches(1.85), Inches(0.35),
                title, font_size=16, color=GOLD, bold=True)
    lines = desc.split("\n")
    tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.65), Inches(1.85), Inches(1.8))
    tf = tb.text_frame
    tf.word_wrap = True
    for k, line in enumerate(lines):
        if k == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(10)
        p.font.color.rgb = LIGHT_TEXT
        p.font.name = "Microsoft YaHei"
        p.space_after = Pt(2)

# 设计风格说明
add_textbox(slide, Inches(0.8), Inches(4.5), Inches(12), Inches(0.4),
            "设计风格", font_size=18, color=GOLD_LIGHT, bold=True)

style_items = [
    ("主色调", "金色系 #c9a96e / #e0c78a", "呼应佛教文化，温暖庄重"),
    ("背景", "深蓝黑 #0a0e27 / #131840", "营造沉浸感，对比鲜明"),
    ("卡片", "玻璃态半透明 + 金色边框", "现代感，层次分明"),
    ("适配", "游客端移动优先，管理端桌面完整", "多端兼容"),
]

for i, (label, value, note) in enumerate(style_items):
    left = Inches(0.8 + i * 3.2)
    top = Inches(5.0)
    add_rect(slide, left, top, Inches(2.9), Inches(0.9), fill_color=BG_CARD, border_color=GOLD_LIGHT, radius=Inches(0.08))
    add_textbox(slide, left + Inches(0.15), top + Inches(0.08), Inches(2.6), Inches(0.25),
                label, font_size=11, color=GOLD, bold=True)
    add_textbox(slide, left + Inches(0.15), top + Inches(0.35), Inches(2.6), Inches(0.25),
                value, font_size=12, color=WHITE, bold=True)
    add_textbox(slide, left + Inches(0.15), top + Inches(0.62), Inches(2.6), Inches(0.2),
                note, font_size=9, color=LIGHT_TEXT)


# ── 幻灯片 10: 产品展示 — 管理端 ──────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "05 产品展示", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "管理端界面展示", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

admin_pages = [
    ("数据看板 Dashboard", [
        "● 平台运营统计卡片（今日/本周/满意度/用户数）",
        "● 月度游客量趋势图（柱状图+折线图，14万条数据）",
        "● 满意度分布环形饼图 (1-5星)",
        "● 游客年龄/性别分布图",
        "● 景区类型对比柱状图 (8种类型)",
        "● 消费构成饼图 (门票/餐饮/购物/交通/娱乐)",
        "● 热门问题Top 10排名",
    ]),
    ("知识库管理", [
        "● 文档列表展示（名称/类型/状态/时间）",
        "● 支持上传 .docx / .txt / .md 格式",
        "● 自动文本解析和知识片段索引",
        "● 支持重新索引和删除操作",
        "● 索引完成后AI即可引用新知识",
    ]),
    ("数字人配置", [
        "● 外观设置（名称/形象/服装）",
        "● 语音参数（语速/音调/音量）",
        "● 个性设置（欢迎语/回复风格）",
        "● 支持正式/活泼/简洁三种风格",
    ]),
    ("游客舆情分析", [
        "● 满意度趋势分析（近30天）",
        "● 交互日志查看（分页50条）",
        "● CSV数据导出（带BOM）",
        "● 兼容Excel直接打开",
    ]),
]

for i, (title, items) in enumerate(admin_pages):
    row = i // 2
    col = i % 2
    left = Inches(0.8 + col * 6.2)
    top = Inches(1.4 + row * 2.95)
    add_rect(slide, left, top, Inches(5.9), Inches(2.7), fill_color=BG_CARD, border_color=GOLD, radius=Inches(0.1))
    add_decor_line(slide, left + Inches(0.2), top + Inches(0.15), Inches(0.5), GOLD, Pt(3))
    add_textbox(slide, left + Inches(0.2), top + Inches(0.25), Inches(5.3), Inches(0.35),
                title, font_size=18, color=GOLD, bold=True)
    tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.7), Inches(5.3), Inches(1.8))
    tf = tb.text_frame
    tf.word_wrap = True
    for k, item in enumerate(items):
        if k == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = item
        p.font.size = Pt(11)
        p.font.color.rgb = LIGHT_TEXT
        p.font.name = "Microsoft YaHei"
        p.space_after = Pt(3)


# ── 幻灯片 11: 测试数据 ────────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "06 测试数据", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "性能指标与测试结果", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

# 关键指标卡片
kpi_data = [
    ("14万+", "竞赛测试数据", "平台分析数据基础"),
    (">90%", "事实准确率", "RAG回答正确率"),
    ("<50ms", "本地检索延迟", "sql.js内存数据库"),
    ("5-7s", "端到端回复时间", "含LLM推理"),
    ("<2s", "首字延迟", "SSE流式推送"),
    ("21个", "示范景区景点", "无锡灵山胜境"),
]

for i, (value, label, desc) in enumerate(kpi_data):
    left = Inches(0.8 + i * 2.1)
    top = Inches(1.4)
    add_rect(slide, left, top, Inches(1.9), Inches(1.3), fill_color=BG_CARD, border_color=GOLD, radius=Inches(0.08))
    add_textbox(slide, left, top + Inches(0.1), Inches(1.9), Inches(0.5),
                value, font_size=28, color=GOLD, bold=True, align=PP_ALIGN.CENTER)
    add_textbox(slide, left, top + Inches(0.65), Inches(1.9), Inches(0.3),
                label, font_size=12, color=WHITE, bold=True, align=PP_ALIGN.CENTER)
    add_textbox(slide, left, top + Inches(0.95), Inches(1.9), Inches(0.25),
                desc, font_size=9, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)

# 测试详情
add_textbox(slide, Inches(0.8), Inches(3.0), Inches(12), Inches(0.4),
            "测试方案与结果", font_size=18, color=GOLD_LIGHT, bold=True)

test_data = [
    ("RAG 准确率测试", "20+ 景区知识问题", "人工验证准确率 >90%", "✓ 通过"),
    ("语音延迟测试", "端到端语音交互", "平均响应 <5s", "✓ 通过"),
    ("UI流程走查", "游客完整导览旅程", "注册→登录→对话→路线→反馈", "✓ 通过"),
    ("管理功能测试", "文档上传→索引→验证", "端到端知识库生命周期", "✓ 通过"),
    ("数据看板校验", "图表数据与源数据对比", "7种图表数据一致性检查", "✓ 通过"),
    ("降级策略验证", "模拟大模型不可用", "自动切换本地检索模式", "✓ 通过"),
    ("并发测试", "多用户同时对话", "10并发SSE连接稳定", "✓ 通过"),
]

# 表头
headers = ["测试项", "覆盖范围", "方法/指标", "结果"]
col_widths = [Inches(3.0), Inches(3.5), Inches(3.8), Inches(1.5)]
for j, (header, cw) in enumerate(zip(headers, col_widths)):
    h_left = sum(col_widths[:j]) + Inches(0.8)
    add_rect(slide, h_left, Inches(3.5), cw, Inches(0.4), fill_color=GOLD, radius=None)
    add_textbox(slide, h_left, Inches(3.52), cw, Inches(0.35),
                header, font_size=12, color=DARK_TEXT, bold=True, align=PP_ALIGN.CENTER)

for i, (item, scope, method, result) in enumerate(test_data):
    row_color = BG_CARD if i % 2 == 0 else RGBColor(0x18, 0x1E, 0x48)
    data_row = [item, scope, method, result]
    for j, (cell, cw) in enumerate(zip(data_row, col_widths)):
        cell_left = sum(col_widths[:j]) + Inches(0.8)
        add_rect(slide, cell_left, Inches(3.9 + i * 0.42), cw, Inches(0.42), fill_color=row_color, border_color=RGBColor(0x22, 0x28, 0x50), radius=None)
        add_textbox(slide, cell_left + Inches(0.1), Inches(3.92 + i * 0.42), cw - Inches(0.2), Inches(0.38),
                    cell, font_size=10, color=(GREEN_ACCENT if "✓" in cell else LIGHT_TEXT),
                    bold=("✓" in cell), align=PP_ALIGN.CENTER)


# ── 幻灯片 12: 创新亮点与技术优势 ──────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "06 测试数据", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "竞品对比优势", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

compare_headers = ["对比维度", "传统语音导览机", "通用AI聊天机器人", "本系统"]
compare_widths = [Inches(2.0), Inches(3.2), Inches(3.2), Inches(3.5)]
for j, (header, cw) in enumerate(zip(compare_headers, compare_widths)):
    h_left = sum(compare_widths[:j]) + Inches(0.8)
    add_rect(slide, h_left, Inches(1.5), cw, Inches(0.45), fill_color=GOLD, radius=None)
    add_textbox(slide, h_left, Inches(1.53), cw, Inches(0.4),
                header, font_size=12, color=DARK_TEXT, bold=True, align=PP_ALIGN.CENTER)

compare_rows = [
    ("知识准确性", "预录内容，无法更新", "可能产生幻觉", "RAG增强，引用真实数据 ✓"),
    ("交互方式", "按键选择，单向播放", "仅文字对话", "文字+语音双向，数字人 ✓"),
    ("个性化", "无", "有限", "7种偏好标签，智能推荐 ✓"),
    ("内容更新", "需重新录制", "无法针对性更新", "文档上传自动索引 ✓"),
    ("景区适配", "专属定制，成本高", "无景区专业知识", "专为景区深度优化 ✓"),
    ("数据运营", "无", "无", "14万条数据分析看板 ✓"),
    ("部署成本", "硬件设备购置", "按Token付费", "开源技术栈，零额外成本 ✓"),
    ("离线可用", "✓ 完全离线", "✗ 必须联网", "LLM不可用时自动降级 ✓"),
]

for i, (dim, old, generic, ours) in enumerate(compare_rows):
    row_color = BG_CARD if i % 2 == 0 else RGBColor(0x18, 0x1E, 0x48)
    cells = [dim, old, generic, ours]
    for j, (cell, cw) in enumerate(zip(cells, compare_widths)):
        cell_left = sum(compare_widths[:j]) + Inches(0.8)
        add_rect(slide, cell_left, Inches(1.95 + i * 0.55), cw, Inches(0.55),
                 fill_color=row_color, border_color=RGBColor(0x22, 0x28, 0x50), radius=None)
        is_ours = "✓" in cell
        add_textbox(slide, cell_left + Inches(0.1), Inches(1.98 + i * 0.55), cw - Inches(0.2), Inches(0.5),
                    cell, font_size=10,
                    color=(GREEN_ACCENT if is_ours else (GOLD if j == 0 else LIGHT_TEXT)),
                    bold=(is_ours or j == 0), align=(PP_ALIGN.CENTER if j > 0 else PP_ALIGN.LEFT))


# ── 幻灯片 13: 团队介绍 ────────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "07 团队介绍", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "团队构成与分工", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

team_roles = [
    ("👨‍💻", "前端开发", "Vue 3 + Vite\n游客端 & 管理端\n数字人SVG动画\n多端适配", GOLD),
    ("⚙️", "后端开发", "Express.js API\nRAG检索管道\n数据库设计\n认证安全体系", GOLD_LIGHT),
    ("🤖", "AI工程", "讯飞星火接入\nPrompt工程\n检索策略优化\n准确率评测", RGBColor(0x7E, 0xC8, 0xE3)),
    ("🎨", "产品设计", "产品需求定义\nUI/UX设计\n交互流程设计\n用户测试验证", RGBColor(0x8B, 0xB8, 0x8F)),
    ("📊", "数据分析", "14万数据处理\n看板图表开发\n用户画像分析\n运营策略建议", RGBColor(0xC9, 0x9E, 0xAB)),
]

for i, (icon, role, desc, color) in enumerate(team_roles):
    left = Inches(0.8 + i * 2.5)
    top = Inches(1.5)
    add_rect(slide, left, top, Inches(2.2), Inches(3.0), fill_color=BG_CARD, border_color=color, radius=Inches(0.12))
    add_textbox(slide, left, top + Inches(0.2), Inches(2.2), Inches(0.6),
                icon, font_size=36, align=PP_ALIGN.CENTER)
    add_textbox(slide, left, top + Inches(0.85), Inches(2.2), Inches(0.35),
                role, font_size=18, color=color, bold=True, align=PP_ALIGN.CENTER)
    add_decor_line(slide, left + Inches(0.6), top + Inches(1.2), Inches(1.0), color, Pt(2))
    desc_lines = desc.split("\n")
    tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(1.4), Inches(1.8), Inches(1.4))
    tf = tb.text_frame
    tf.word_wrap = True
    for k, line in enumerate(desc_lines):
        if k == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(11)
        p.font.color.rgb = LIGHT_TEXT
        p.font.name = "Microsoft YaHei"
        p.alignment = PP_ALIGN.CENTER
        p.space_after = Pt(3)

# 技术栈总结
add_textbox(slide, Inches(0.8), Inches(4.8), Inches(12), Inches(0.4),
            "团队技术积累", font_size=18, color=GOLD_LIGHT, bold=True)
add_decor_line(slide, Inches(0.8), Inches(5.2), Inches(1.0), GOLD_LIGHT, Pt(2))

stack_text = (
    "前端：Vue 3.5 + Vite 8 + Pinia 3.0 + ECharts 5 + Vue Router 4  │  "
    "后端：Express 4.22 + sql.js 1.14 + JWT + bcrypt  │  "
    "AI：讯飞星火 Spark v3.5 + RAG + WebSocket + SSE  │  "
    "语音：Web Speech API (ASR+TTS) + SVG数字人  │  "
    "工程化：pnpm monorepo + concurrently + Docker"
)
add_textbox(slide, Inches(0.8), Inches(5.4), Inches(11.5), Inches(0.8),
            stack_text, font_size=12, color=LIGHT_TEXT)


# ── 幻灯片 14: 项目价值与展望 ──────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_textbox(slide, Inches(0.8), Inches(0.3), Inches(4), Inches(0.5),
            "项目价值", font_size=12, color=GOLD_LIGHT)
add_textbox(slide, Inches(0.8), Inches(0.55), Inches(4), Inches(0.6),
            "项目价值与未来展望", font_size=28, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(1.1), Inches(1.8), GOLD, Pt(3))

values = [
    ("🎯", "社会价值", "降低景区文化理解门槛，让每位游客都能获得专业导览服务\n推动文旅产业数字化转型，助力智慧景区建设"),
    ("💰", "商业价值", "大幅降低人工导览成本，5A级景区可节省年数百万导游费用\n通过数据分析辅助景区运营决策，提升游客消费转化率"),
    ("🔬", "技术价值", "验证了RAG+LLM在垂直领域的可行性和实用性\n为中小景区提供了低成本、可复制的智能化解决方案"),
]

for i, (icon, title, desc) in enumerate(values):
    left = Inches(0.8 + i * 4.1)
    top = Inches(1.5)
    add_rect(slide, left, top, Inches(3.8), Inches(2.2), fill_color=BG_CARD, border_color=GOLD, radius=Inches(0.1))
    add_textbox(slide, left + Inches(0.2), top + Inches(0.15), Inches(3.4), Inches(0.4),
                f"{icon}  {title}", font_size=20, color=GOLD, bold=True)
    desc_lines = desc.split("\n")
    tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.7), Inches(3.4), Inches(1.3))
    tf = tb.text_frame
    tf.word_wrap = True
    for k, line in enumerate(desc_lines):
        if k == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(11)
        p.font.color.rgb = LIGHT_TEXT
        p.font.name = "Microsoft YaHei"
        p.space_after = Pt(6)

# 未来展望
add_textbox(slide, Inches(0.8), Inches(4.0), Inches(12), Inches(0.4),
            "未来展望", font_size=22, color=GOLD, bold=True)
add_decor_line(slide, Inches(0.8), Inches(4.5), Inches(1.2), GOLD, Pt(2))

future_items = [
    "✦  多景区适配框架：将灵山胜境示范经验抽象为景区适配模板，支持快速复制到其他4A/5A级景区",
    "✦  3D数字人升级：引入Three.js或Live2D技术，打造更加逼真的3D数字人形象",
    "✦  多语言国际化：增加英/日/韩等多语言支持，服务入境游客群",
    "✦  AR实景导览：结合WebXR和GPS定位，实现AR实景叠加导览信息",
    "✦  多模态能力增强：接入视觉理解模型，支持游客拍照识别景点和文物",
    "✦  IoT智慧景区集成：对接景区物联网设备（客流监控、电子票务、智能停车），构建统一智慧景区平台",
]

for i, item in enumerate(future_items):
    add_textbox(slide, Inches(1.2), Inches(4.8 + i * 0.38), Inches(11), Inches(0.35),
                item, font_size=12, color=LIGHT_TEXT)


# ── 幻灯片 15: 尾页 ─────────────────────────────────
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_bg(slide, BG_DARK)

add_decor_line(slide, Inches(2), Inches(1.8), Inches(9.333), GOLD, Pt(4))
add_decor_line(slide, Inches(2), Inches(1.9), Inches(9.333), GOLD_LIGHT, Pt(2))

add_textbox(slide, Inches(2), Inches(2.3), Inches(9.333), Inches(1.2),
            "感谢聆听", font_size=52, color=GOLD, bold=True, align=PP_ALIGN.CENTER)

add_textbox(slide, Inches(2), Inches(3.5), Inches(9.333), Inches(0.6),
            "THANK YOU", font_size=22, color=GOLD_LIGHT, align=PP_ALIGN.CENTER)

add_decor_line(slide, Inches(5), Inches(4.3), Inches(3.333), GOLD_LIGHT, Pt(2))
add_decor_line(slide, Inches(5), Inches(4.4), Inches(3.333), GOLD, Pt(3))

add_textbox(slide, Inches(2), Inches(5.0), Inches(9.333), Inches(0.5),
            "景区导览服务AI数字人", font_size=24, color=WHITE, bold=True, align=PP_ALIGN.CENTER)
add_textbox(slide, Inches(2), Inches(5.5), Inches(9.333), Inches(0.4),
            "让每一位游客都能享受智能化的导览服务", font_size=16, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)

add_textbox(slide, Inches(2), Inches(6.3), Inches(9.333), Inches(0.4),
            "技术栈：Vue 3 + Express.js + SQLite + 讯飞星火大模型 + Web Speech API",
            font_size=12, color=LIGHT_TEXT, align=PP_ALIGN.CENTER)


# ── 保存 ─────────────────────────────────────────
output_path = r"e:\大三软件杯\景区导览服务AI数字人\展示文档\景区导览服务AI数字人—产品方案介绍.pptx"
prs.save(output_path)
print(f"PPT已生成: {output_path}")
print(f"共 {len(prs.slides)} 页幻灯片")
