# 禾 · 媒体记录助手 Skill

管理影视和书籍的观影/阅读记录的 AI Skill。

## 安装

### 方式一：Qoder Skill 安装

```bash
npx skills add Lynneu/herv-viewport
```

### 方式二：手动安装

将本仓库克隆到本地，在 AI 助手中配置 Skill 路径指向本目录。

## 使用前提

1. 在 [herv.me](https://herv.me) 注册账号
2. 登录后在「我的」页面点击「生成密钥」
3. 复制 API 密钥
4. 在 AI 对话中执行：

```bash
node scripts/he.mjs setkey <你的API密钥>
```

## 功能

- 搜索电影、剧集、书籍
- 添加想看/已看记录
- 评分和评价
- 查看记录列表
- 热门推荐
- 删除记录

## 技术要求

- Node.js 18+
- 零依赖（无需 npm install）
- 需要能访问 herv.me
