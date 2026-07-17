---
name: herv-viewport
description: 管理影视和书籍的观影/阅读记录，包括搜索、添加想看/已看、评分、查看列表。使用内嵌的 he 脚本执行操作，零依赖，API 密钥通过代理服务器安全隐藏。当用户提到想看、已看、搜电影、搜剧、搜书、评分、观看记录、阅读记录时触发。
---

# 禾 · 媒体记录助手

## 首次设置

用户需要先在 [herv.me](https://herv.me) 网站注册账号，然后在「我的」页面生成 API 密钥。

获取密钥后，执行：

```bash
node scripts/he.mjs setkey <用户的API密钥>
```

这会将密钥保存到 `~/.he/config.json`，之后所有命令自动使用该密钥。

## 认证检查

在执行任何操作前，先运行 `whoami` 检查登录状态：

```bash
node scripts/he.mjs whoami
```

如果返回 `authenticated: false`，引导用户设置 API 密钥。

## 核心流程：搜索 → 添加记录

**添加记录前必须先搜索**，搜索结果包含封面、简介、标签等信息，添加时必须一并传入，否则记录会缺少封面和简介。

### 第 1 步：搜索

```bash
node scripts/he.mjs search "盗梦空间"
node scripts/he.mjs search "三体" --type book
```

搜索返回 JSON 数组，每条结果包含：
```json
{
  "title": "盗梦空间",
  "type": "movie",
  "year": "2010",
  "overview": "剧情简介...",
  "cover_url": "https://image.tmdb.org/t/p/w300/xxx.jpg",
  "external_id": "27205",
  "external_source": "tmdb",
  "tags": []
}
```

### 第 2 步：添加记录（使用搜索结果中的完整信息）

```bash
node scripts/he.mjs add \
  --title "盗梦空间" \
  --type movie \
  --status watched \
  --rating 9 \
  --external-id 27205 \
  --external-source tmdb \
  --cover-url "https://image.tmdb.org/t/p/w300/xxx.jpg" \
  --overview "剧情简介..." \
  --tags ""
```

书籍示例（tags 来自 Open Library 的 subject 字段）：

```bash
node scripts/he.mjs add \
  --title "三体" \
  --type book \
  --status wishlist \
  --external-id /works/OL45804W \
  --external-source openlibrary \
  --cover-url "https://covers.openlibrary.org/b/id/xxx-L.jpg" \
  --overview "刘慈欣" \
  --tags "Science fiction,Chinese fiction"
```

### add 命令参数说明

| 参数 | 必填 | 说明 |
|------|------|------|
| --title | 是 | 标题 |
| --type | 是 | movie / tv / book |
| --status | 是 | watched（已看）/ wishlist（想看） |
| --rating | 否 | 评分 1-10，默认 0 |
| --review | 否 | 短评 |
| --cover-url | 否 | 封面 URL（从搜索结果获取） |
| --overview | 否 | 简介（从搜索结果获取） |
| --external-id | 否 | 外部 ID（从搜索结果获取） |
| --external-source | 否 | tmdb / openlibrary |
| --tags | 否 | 逗号分隔的标签（从搜索结果获取） |
| --watched-date | 否 | 观看日期 YYYY-MM-DD，默认今天 |

## 其他命令

### 查看记录列表

```bash
node scripts/he.mjs list
node scripts/he.mjs list --status watched
node scripts/he.mjs list --status wishlist --type movie
```

### 更新记录

```bash
node scripts/he.mjs update <record-id> --rating 8 --review "很好看"
node scripts/he.mjs update <record-id> --status watched
```

### 删除记录

```bash
node scripts/he.mjs delete <record-id>
```

### 热门推荐

```bash
node scripts/he.mjs trending
node scripts/he.mjs trending --type tv
```

## 对话流程

1. **搜索**：用户说「搜一下 XXX」→ 执行 search → 展示结果
2. **添加**：用户说「想看这个」→ 从刚才搜索结果中取 cover_url/overview/tags → 执行 add
3. **标记已看**：用户说「看完了」→ 执行 update，status=watched + 评分
4. **查看列表**：用户说「我的列表」→ 执行 list
5. **删除**：用户说「删掉这条」→ 执行 delete
6. **推荐**：用户说「推荐一下」→ 执行 trending

## 错误处理

- 如果 `whoami` 返回 `authenticated: false`，引导用户到 herv.me 生成密钥并执行 `setkey`
- 如果网络请求失败，提示用户检查网络连接
- 所有错误都返回 `{ error: "..." }` 格式

## 技术说明

- 脚本零依赖，仅需 Node.js 18+（内置 fetch）
- 所有 API 请求通过 `https://herv.me/api/*` 代理，API 密钥存储在本地 `~/.he/config.json`
- 不会暴露 Supabase 或 TMDB 的密钥
