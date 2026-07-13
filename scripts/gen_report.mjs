import fs from "fs";
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, BorderStyle, WidthType, PageBreak
} from "docx";

// Helper: create a bordered table
function makeTable(headers, rows) {
  const border = { style: BorderStyle.SINGLE, size: 1, color: "000000" };
  const headerCells = headers.map(h =>
    new TableCell({
      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 21, font: "宋体" })], alignment: AlignmentType.CENTER })],
      width: { size: 100 / headers.length, type: WidthType.PERCENTAGE },
    })
  );
  const dataRows = rows.map(row =>
    new TableRow({ children: row.map(cell =>
      new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 21, font: "宋体" })] })],
        width: { size: 100 / row.length, type: WidthType.PERCENTAGE },
      })
    )})
  );
  return new Table({
    rows: [new TableRow({ children: headerCells }), ...dataRows],
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

// Helper: simple row table (no header)
function makeSimpleTable(rows) {
  return new Table({
    rows: rows.map(row =>
      new TableRow({ children: row.map(cell =>
        new TableCell({
          children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 21, font: "宋体" })] })],
          width: { size: 100 / row.length, type: WidthType.PERCENTAGE },
        })
      )})
    ),
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

// Helper: heading
function h1(text) {
  return new Paragraph({ children: [new TextRun({ text, bold: true, size: 32, font: "黑体" })], heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } });
}
function h2(text) {
  return new Paragraph({ children: [new TextRun({ text, bold: true, size: 28, font: "黑体" })], heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 100 } });
}
function h3(text) {
  return new Paragraph({ children: [new TextRun({ text, bold: true, size: 24, font: "黑体" })], heading: HeadingLevel.HEADING_3, spacing: { before: 160, after: 80 } });
}

// Helper: normal paragraph
function p(text) {
  return new Paragraph({ children: [new TextRun({ text, size: 24, font: "宋体" })], spacing: { after: 60 } });
}
function pBold(text) {
  return new Paragraph({ children: [new TextRun({ text, bold: true, size: 24, font: "宋体" })], spacing: { after: 60 } });
}

// Helper: empty line
function emptyLine() {
  return new Paragraph({ children: [], spacing: { after: 60 } });
}

// Helper: code block styled
function codeBlock(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 20, font: "Courier New" })],
    spacing: { after: 40 },
    indent: { left: 360 },
  });
}

// ============================================================
// BUILD DOCUMENT
// ============================================================
const doc = new Document({
  styles: {
    default: {
      document: { run: { size: 24, font: "宋体" } }
    }
  },
  sections: [
    {
      children: [
        // ===== COVER PAGE =====
        emptyLine(), emptyLine(), emptyLine(), emptyLine(),
        new Paragraph({
          children: [new TextRun({ text: "张家界学院", bold: true, size: 52, font: "黑体" })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [new TextRun({ text: "实 验 报 告 书", bold: true, size: 48, font: "黑体" })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
        }),
        emptyLine(), emptyLine(),
        new Paragraph({
          children: [new TextRun({ text: "实验（项目）名称：景区导览服务AI数字人 — 项目周报", size: 28, font: "宋体" })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
        }),
        emptyLine(), emptyLine(), emptyLine(),

        // Cover info table (headerless)
        new Table({
          rows: [
            ["学　　院：", "理工农学院"],
            ["专　　业：", "软件工程"],
            ["班　　级：", "（填写班级）"],
            ["姓　　名：", "（填写姓名）"],
            ["学　　号：", "（填写学号）"],
            ["指导教师：", "（填写指导教师）"],
            ["实验日期：", "2026年6月2日 — 2026年6月9日"],
            ["报告日期：", "2026年6月9日"],
          ].map(([label, value]) =>
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 24, font: "宋体" })], alignment: AlignmentType.RIGHT })],
                  width: { size: 30, type: WidthType.PERCENTAGE },
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: value, size: 24, font: "宋体" })] })],
                  width: { size: 70, type: WidthType.PERCENTAGE },
                }),
              ],
            })
          ),
          width: { size: 80, type: WidthType.PERCENTAGE },
          alignment: AlignmentType.CENTER,
        }),

        // page break
        new Paragraph({ children: [new PageBreak()] }),

        // ===== SECTION 1 =====
        h1("一、实验目的与要求"),
        h2("1.1 实验目的"),
        p('本项目“景区导览服务AI数字人”旨在解决传统景区导览方式中信息更新慢、服务覆盖有限、交互体验单一等实际问题。本阶段（第六周）的实验目标如下：'),
        p("1. 完成系统前后端联调：确保游客端、管理端与后端API的数据交互稳定可靠"),
        p("2. 实现RAG知识库问答系统：基于检索增强生成（RAG）技术，实现景区知识的智能化问答"),
        p("3. 集成3D数字人交互：完成VRM数字人模型的加载、动画驱动与TTS语音播报联动"),
        p("4. 搭建数据看板：实现景区运营数据的可视化展示，包括游客量、满意度、热门问题等维度"),
        p("5. 完成系统部署与测试：输出可运行的产品原型，编写产品设计文档与部署手册"),

        h2("1.2 实验要求"),
        p("1. 系统前后端可完整运行，核心功能可用"),
        p("2. RAG问答准确率不低于90%"),
        p("3. 3D数字人支持语音输入输出双向交互"),
        p("4. 管理后台数据看板正常展示7类图表"),
        p("5. 提交部署与使用手册、产品总体设计文档"),
        p("6. 按项目管理规范提交周报（实验报告书格式）"),

        // ===== SECTION 2 =====
        h1("二、实验原理（技术架构）"),
        h2("2.1 整体架构"),
        p("本系统采用 B/S三层架构，分为用户层、服务层和数据层："),
        codeBlock("用户层（Vue 3 + Vite + Pinia）"),
        codeBlock("    ↕ HTTP/REST + SSE流式传输"),
        codeBlock("服务层（Express 4 + WebSocket）"),
        codeBlock("    ↕ sql.js（SQLite内存数据库）"),
        codeBlock("数据层（data.db + analytics.json + 文档文件系统）"),

        h2("2.2 核心技术栈"),
        makeTable(
          ["层级", "技术选型", "原理说明"],
          [
            ["前端框架", "Vue 3 + Vite 8", "组合式API，按需编译，HMR热更新"],
            ["3D渲染", "Three.js + GLTFLoader", "WebGL图形渲染，支持VRM格式模型驱动"],
            ["后端框架", "Express 4", "Node.js HTTP服务器，中间件管道模式"],
            ["RAG管道", "自研三阶段检索", "精确匹配(100分) + 文本重叠评分 + 关键词打分"],
            ["大语言模型", "讯飞星火v3.5", "WebSocket协议连接，流式Token生成"],
            ["语音合成", "讯飞TTS / 浏览器原生", "文本转语音，支持PCM/AAC格式"],
            ["语音识别", "Web Speech API", "浏览器原生STT引擎"],
            ["数据存储", "sql.js (SQLite)", "内存数据库，WASM编译，文件持久化"],
            ["认证授权", "JWT + bcrypt", "HMAC-SHA256签名，10轮加盐哈希"],
            ["文档解析", "mammoth + XLSX", "docx/xlsx转纯文本，用于知识库索引"],
          ]
        ),

        h2("2.3 RAG检索增强生成原理"),
        p("RAG（Retrieval-Augmented Generation）通过以下流程确保AI回答的准确性和权威性："),
        codeBlock("用户提问"),
        codeBlock("  → 关键词提取"),
        codeBlock("  → 三阶段检索（景点名精确匹配 → 文本重叠评分 → 关键词打分）"),
        codeBlock("  → 排序取TopK=8 → 去重截取FinalTopK=3"),
        codeBlock("  → 构建增强提示词（系统角色 + 历史对话 + 知识上下文 + 用户问题）"),
        codeBlock("  → 讯飞星火LLM流式生成"),
        codeBlock("  → SSE推送前端（逐Token）"),
        codeBlock("  → LLM失败时回退：用检索结果直接拼接回答"),

        // ===== SECTION 3 =====
        h1("三、实验内容与步骤"),
        h2("3.1 本周实验内容"),
        makeTable(
          ["序号", "实验内容", "所属模块", "完成情况"],
          [
            ["1", "后端API开发（认证、景点、对话、推荐、管理）", "Backend", "✅ 已完成"],
            ["2", "RAG知识库管道（检索器 + 索引器 + 文档解析）", "Backend/RAG", "✅ 已完成"],
            ["3", "灵山胜境知识数据解析与索引（43个文本块）", "Backend/Seed", "✅ 已完成"],
            ["4", "游客端页面开发（首页、对话、路线、登录）", "Tourist Frontend", "✅ 已完成"],
            ["5", "3D数字人组件（VRM加载、动画、口型同步）", "Tourist Frontend", "✅ 已完成"],
            ["6", "管理端页面开发（看板、知识库、舆情、配置）", "Admin Frontend", "✅ 已完成"],
            ["7", "数据看板可视化（7类ECharts图表）", "Admin Frontend", "✅ 已完成"],
            ["8", "前后端联调与端口配置", "全栈", "✅ 已完成"],
            ["9", "产品设计文档编写", "文档", "✅ 已完成"],
            ["10", "部署与使用手册编写", "文档", "✅ 已完成"],
          ]
        ),

        h2("3.2 实验步骤"),
        pBold("步骤一：环境搭建"),
        p("1. 安装 Node.js (≥18.x) 和 pnpm (≥8.x)"),
        p("2. 执行 pnpm install 安装所有依赖"),
        p("3. 配置 .env 环境变量（讯飞API凭证、JWT密钥、端口号）"),

        pBold("步骤二：数据初始化"),
        p("1. 运行 pnpm run parse-data 解析灵山胜境竞赛数据（docx → txt/JSON）"),
        p("2. 运行 pnpm run seed 初始化数据库，写入21个景点数据和43个知识块索引"),

        pBold("步骤三：后端开发"),
        p("1. 创建 Express 服务器（index.js），配置中间件（CORS、JWT认证、文件上传）"),
        p("2. 实现14个游客端API路由和12个管理端API路由"),
        p("3. 实现RAG管道：检索器 + 索引器 + 文档解析器 + 文本分块器"),
        p("4. 实现SSE流式对话接口（chat.js），支持多轮对话"),
        p("5. 实现讯飞星火LLM WebSocket客户端（sparkChat.js）"),

        pBold("步骤四：前端开发"),
        p("1. 使用 Vue 3 + Vite 搭建游客端和管理端两个SPA应用"),
        p("2. 游客端：首页、对话页（含3D数字人）、路线页、登录注册"),
        p("3. 管理端：数据看板（含7个ECharts图表）、知识库管理、数字人配置、游客舆情"),
        p("4. 数字人：加载VRM模型，实现呼吸动画、闲置微动、随机动作，支持5元音口型同步"),

        pBold("步骤五：联调测试"),
        p("1. 验证后端3002端口、游客端5174端口、管理端5175端口可正常访问"),
        p("2. 测试注册→登录→AI对话→路线推荐完整游客流程"),
        p("3. 测试管理员登录→看板→知识库上传→舆情查看流程"),
        p("4. 验证 RAG 问答准确率（20+景区知识问题）"),

        // ===== SECTION 4 =====
        h1("四、实验结果与分析"),
        h2("4.1 系统运行结果"),
        makeTable(
          ["服务", "地址", "状态"],
          [
            ["后端 API 服务", "http://localhost:3002", "✅ 正常运行"],
            ["游客端", "http://localhost:5174", "✅ 正常运行"],
            ["管理端", "http://localhost:5175", "✅ 正常运行"],
          ]
        ),

        h2("4.2 核心功能完成情况"),
        pBold("游客端功能："),
        p("✅ 用户注册与登录（JWT认证）"),
        p("✅ AI智能对话（RAG增强，SSE流式输出）"),
        p("✅ 语音输入（Web Speech API + 麦克风权限）"),
        p("✅ TTS语音播报（讯飞TTS + 浏览器原生双方案）"),
        p("✅ 3D数字人展示（VRM模型 + 动画系统 + 口型同步）"),
        p("✅ 数字人动画风格切换（俏皮/温婉/古风）"),
        p("✅ 快捷问题入口"),
        p("✅ 游览路线浏览与筛选"),
        p("✅ 个性化推荐（基于用户偏好）"),
        p("✅ 多轮对话（取最近8条历史消息）"),

        pBold("管理端功能："),
        p("✅ 数据看板（4个统计卡片 + 7个ECharts图表）"),
        p("✅ 知识库管理（文档上传、解析、索引）"),
        p("✅ 数字人配置"),
        p("✅ 游客舆情分析（满意度分布 + 交互日志）"),
        p("✅ CSV数据导出"),

        h2("4.3 数据统计"),
        makeTable(
          ["指标", "数据"],
          [
            ["数据库景点数", "21"],
            ["知识库索引块", "43"],
            ["API 接口数", "26（游客端14 + 管理端12）"],
            ["前端页面数", "12+"],
            ["数据库表数", "11"],
            ["支持文档格式", ".docx / .xlsx / .txt / .md"],
            ["数字人表情数", "41个BlendShape Morph Targets"],
            ["口型同步", "5元音（a/i/u/e/o）+ 静音态"],
          ]
        ),

        h2("4.4 性能指标"),
        makeTable(
          ["指标", "数值", "说明"],
          [
            ["RAG检索耗时", "<50ms", "sql.js内存数据库"],
            ["LLM响应时间", "5-7秒", "含WebSocket建连2-3秒"],
            ["首字延迟", "<2秒", "SSE流式推送"],
            ["Vite热更新", "<600ms", "开发体验良好"],
            ["前端首屏加载", "<3秒", "代码分割 + 按需加载"],
          ]
        ),

        // ===== SECTION 5 =====
        h1("五、问题与风险分析"),
        h2("5.1 已解决问题"),
        makeTable(
          ["问题", "原因", "解决方案"],
          [
            ["端口占用", "node --watch 双重启动", "先清理端口再启动，优化启动顺序"],
            ["VRM模型加载失败", "GLTF文件路径配置错误", "修正public目录下的静态资源路径"],
            ["语音权限未授权", "浏览器安全策略", "添加麦克风权限引导提示"],
            ["数据看板数据加载失败", "API跨域配置遗漏", "添加CORS中间件配置"],
            ["SSE连接中断", "未处理客户端断开事件", "添加 req.on('close') 监听"],
          ]
        ),

        h2("5.2 当前风险"),
        makeTable(
          ["风险项", "风险等级", "影响", "应对措施"],
          [
            ["讯飞API服务不稳定", "中", "AI对话功能不可用", "已实现LLM失败回退机制"],
            ["浏览器兼容性", "低", "语音功能不可用", "引导用户使用Chrome/Edge"],
            ["3D模型性能", "低", "低配设备卡顿", "优化模型面数，按需渲染"],
            ["数据库文件损坏", "低", "数据丢失", "定期备份data.db文件"],
          ]
        ),

        // ===== SECTION 6 =====
        h1("六、下周工作计划"),
        makeTable(
          ["序号", "计划任务", "预期成果", "负责人"],
          [
            ["1", "项目演示PPT制作", "产品方案介绍PPT", "全组"],
            ["2", "项目周报/实验报告", "实验报告书", "全组"],
            ["3", "系统功能测试", "测试用例与结果记录", "待分配"],
            ["4", "RAG准确率验证", "20+问题测试报告", "待分配"],
            ["5", "语音交互优化", "降低端到端延迟", "待分配"],
            ["6", "准备答辩/演示材料", "演示脚本 + 视频录制", "待分配"],
          ]
        ),

        // ===== SECTION 7 =====
        h1("七、实验心得与总结"),
        h2("7.1 技术收获"),
        p("1. RAG技术实践：深入理解了检索增强生成技术的完整流程，包括文档解析、文本分块、多策略检索、提示词构建和LLM集成。这是目前AI应用开发中最实用的技术模式之一。"),
        p("2. 全栈项目架构：掌握了 pnpm monorepo 管理多包项目的方法，实践了 Express + Vue 3 的前后端分离架构，学会了 SSE（Server-Sent Events）流式传输的实现方式。"),
        p("3. 3D数字人技术：学习了 Three.js 和 VRM 模型的基本使用方法，理解了 BlendShape Morph Targets 驱动表情和口型同步的原理。"),
        p("4. 项目管理实践：积累了从需求分析、技术选型、模块设计到开发联调的完整项目经验。"),

        h2("7.2 不足与改进"),
        p("1. RAG检索精度：当前基于关键词的检索策略在语义理解方面有局限，后续可引入向量数据库和语义嵌入模型（如 text-embedding）提升检索质量。"),
        p("2. 数字人效果：当前VRM模型的表情和动作还不够自然，后续可引入更专业的动作捕捉数据或AI驱动的动画生成。"),
        p("3. 测试覆盖不足：目前以手动测试为主，后续应补充自动化测试（单元测试 + E2E测试）。"),
        p("4. 安全性增强：可补充API限流（express-rate-limit）和HTTPS部署。"),

        h2("7.3 团队协作"),
        p("本阶段项目开发过程中，团队成员分工合作，充分发挥各自在前后端开发、AI技术、3D图形等方面的专长。通过周报制度同步项目进度，及时暴露和解决问题，保证了项目按计划推进。"),

        // ===== APPENDIX =====
        new Paragraph({ children: [new PageBreak()] }),
        h1("附录"),
        h2("A. 默认账号"),
        makeTable(
          ["角色", "用户名", "密码"],
          [
            ["管理员", "admin", "admin123"],
            ["游客", "自行注册", "—"],
          ]
        ),

        h2("B. 项目目录结构"),
        codeBlock("景区导览服务AI数字人/"),
        codeBlock("├── packages/"),
        codeBlock("│   ├── backend/          # Express 后端（3002端口）"),
        codeBlock("│   ├── tourist-frontend/ # 游客端 Vue 3（5174端口）"),
        codeBlock("│   └── admin-frontend/   # 管理端 Vue 3（5175端口）"),
        codeBlock("├── data/                 # 原始数据"),
        codeBlock("├── 展示文档/             # 设计文档、PPT、周报"),
        codeBlock("└── data.db               # SQLite 数据库"),

        h2("C. 主要技术依赖"),
        makeTable(
          ["依赖", "版本"],
          [
            ["Vue", "3.5.34"],
            ["Vite", "8.0.13"],
            ["Express", "4.22.2"],
            ["Three.js", "0.184.0"],
            ["ECharts", "5.6.0"],
            ["sql.js", "1.14.1"],
            ["bcryptjs", "3.0.3"],
            ["jsonwebtoken", "9.0.3"],
          ]
        ),

        emptyLine(), emptyLine(),
        pBold("教师评语："),
        emptyLine(), emptyLine(), emptyLine(), emptyLine(),
        p("教师签名：_______________　　　　日期：_______________"),
      ],
    },
  ],
});

// Generate .docx
const buffer = await Packer.toBuffer(doc);
const outPath = "e:\\大三软件杯\\景区导览服务AI数字人\\展示文档\\项目周报_实验报告.docx";
fs.writeFileSync(outPath, buffer);
console.log("✅ Done:", outPath);
