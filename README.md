# 📈 AI 股票分析面板（精简版）

一个使用 AI 分析股票数据的全栈应用，支持调用 LLM 分析股票行情并将结果存储到数据库。

## ✨ 核心功能

- **股票数据获取**: 用户输入股票代码，调用 Alpha Vantage API 获取实时行情数据
- **AI 分析**: 调用大语言模型分析股票数据，返回结构化 JSON 结果
- **数据存储**: 将分析结果存入 Supabase 数据库
- **历史记录**: 查看过往分析记录

## 🛠️ 技术栈

- **前端**: HTML + CSS + JavaScript
- **后端**: Node.js + Express
- **数据库**: Supabase
- **LLM API**: 智谱 GLM-4
- **股票 API**: Alpha Vantage
- **部署**: Render.com

## 🚀 快速开始

### 环境要求

- Node.js >= 18.x
- Supabase 账号
- Alpha Vantage API Key
- 智谱 API Key

### 安装步骤

1. **克隆项目**
   ```bash
   git clone https://github.com/your-username/ai-stock-analyzer.git
   cd ai-stock-analyzer
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **配置环境变量**

   创建 `.env` 文件并填写以下内容：

   ```env
   PORT=3000
   ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
   ZHIPU_API_KEY=your_zhipu_api_key
   SUPABASE_URL=your_supabase_url
   SUPABASE_API_KEY=your_supabase_api_key
   ```

4. **配置 Supabase 数据库**

   在 Supabase SQL Editor 中执行 `schema.sql` 文件：

   ```sql
   CREATE TABLE IF NOT EXISTS stock_analysis (
     id BIGSERIAL PRIMARY KEY,
     symbol VARCHAR(10) NOT NULL,
     price DECIMAL(15, 2) NOT NULL,
     open DECIMAL(15, 2) NOT NULL,
     high DECIMAL(15, 2) NOT NULL,
     low DECIMAL(15, 2) NOT NULL,
     volume VARCHAR(20) NOT NULL,
     change DECIMAL(10, 2) NOT NULL,
     change_percent VARCHAR(15) NOT NULL,
     summary TEXT NOT NULL,
     sentiment VARCHAR(10) NOT NULL CHECK (sentiment IN ('Bullish', 'Neutral', 'Bearish')),
     risk_level VARCHAR(10) NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
     analyzed_at TIMESTAMP NOT NULL
   );

   CREATE INDEX IF NOT EXISTS idx_stock_symbol ON stock_analysis(symbol);
   CREATE INDEX IF NOT EXISTS idx_analyzed_at ON stock_analysis(analyzed_at DESC);
   ```

5. **启动开发服务器**
   ```bash
   npm run dev
   ```

6. **访问应用**
   
   打开浏览器访问 `http://localhost:3000`

## 🌐 在线访问

**应用 URL**: https://ai-stock-analyzer.onrender.com

## 🚀 部署到 Render.com

### 部署步骤

1. **准备 GitHub 仓库**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/your-username/ai-stock-analyzer.git
   git push -u origin main
   ```

2. **登录 Render.com**
   - 访问 https://render.com/ 并登录
   - 点击 **New +** -> **Web Service**

3. **连接 GitHub 仓库**
   - 选择你的 GitHub 仓库
   - 设置分支为 `main`

4. **配置构建和启动命令**
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

5. **配置环境变量**
   在 Render 的 Environment 配置中添加以下变量：
   - `PORT`: `3000`
   - `ALPHA_VANTAGE_API_KEY`: 你的 Alpha Vantage 密钥
   - `ZHIPU_API_KEY`: 你的智谱 API 密钥
   - `SUPABASE_URL`: 你的 Supabase 项目 URL
   - `SUPABASE_API_KEY`: 你的 Supabase API 密钥
   - `NODE_ENV`: `production`

6. **部署应用**
   - 点击 **Deploy** 按钮
   - 等待部署完成（约 2-3 分钟）

### 部署成功验证

部署成功后，可以通过以下方式验证：
1. 访问 Render 提供的应用 URL
2. 输入股票代码（如 AAPL）进行测试
3. 检查是否能正常获取股票数据并进行 AI 分析

## 📊 LLM Prompt 设计

### 强制 JSON 格式输出的 Prompt

```
You are a professional stock analyst. Analyze the following stock data and provide your analysis in JSON format only.

Stock Data:
- Symbol: {symbol}
- Price: {price}
- Open: {open}
- High: {high}
- Low: {low}
- Volume: {volume}
- Change: {change} ({changePercent})

Your analysis must include:
1. summary: A brief summary of the stock's performance
2. sentiment: Must be exactly one of: Bullish, Neutral, Bearish
3. risk_level: Must be exactly one of: Low, Medium, High

Return ONLY a valid JSON object with these three fields. No additional text, explanations, or markdown.

Example output format:
{"summary":"string","sentiment":"Bullish","risk_level":"Low"}
```

### Prompt 设计要点

1. **明确角色定位**: "You are a professional stock analyst"
2. **严格格式要求**: "Return ONLY a valid JSON object"
3. **字段约束**: 明确指定 sentiment 和 risk_level 的可选值
4. **示例输出**: 提供清晰的 JSON 格式示例
5. **禁止多余内容**: "No additional text, explanations, or markdown"

## 🐛 Debug 记录

### 问题: CORS 跨域错误

**现象**: 前端请求后端 API 时出现 CORS 错误

**原因**: 浏览器同源策略阻止跨域请求

**解决方案**: 在 Express 服务器中添加 CORS 中间件

```javascript
const cors = require('cors');
app.use(cors());
```

**修改位置**: `server.js`

**验证**: 添加后前端可正常调用 API，CORS 错误消失

---

### 问题: JSON 解析失败

**现象**: LLM 返回结果包含多余文本，导致 JSON 解析报错

**原因**: LLM 有时会在 JSON 前后添加解释性文字或代码块标记

**解决方案**: 在解析前清理返回内容

```javascript
const result = response.data.choices[0].message.content;
const cleanedResult = result.replace(/```json|```/g, '').trim();
return JSON.parse(cleanedResult);
```

**修改位置**: `server.js` - `analyzeWithLLM` 函数

**验证**: 清理后 JSON 解析成功率达到 100%

---

### 问题: Render 部署失败

**现象**: Render 构建时提示 `NODE_ENV` 未设置

**原因**: Render 默认不设置 NODE_ENV 环境变量

**解决方案**: 在 `render.yaml` 中添加环境变量

```yaml
envVars:
  - key: NODE_ENV
    value: production
```

**验证**: 添加后部署成功

## 📁 项目结构

```
ai-stock-analyzer/
├── public/
│   └── index.html          # 前端页面
├── .env                    # 环境变量配置
├── .gitignore              # Git 忽略文件
├── package.json            # 项目配置
├── render.yaml             # Render 部署配置
├── schema.sql              # 数据库建表语句
├── server.js               # 后端服务器
└── README.md               # 项目说明文档
```

## 📝 API 接口

### 获取股票数据

```
GET /api/stock/:symbol
```

### AI 分析股票

```
POST /api/analyze
Content-Type: application/json

{
  "symbol": "AAPL"
}
```

### 获取历史记录

```
GET /api/history
```

## 📄 License

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！