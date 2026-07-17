---
name: he-media-tracker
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

## 命令参考

所有命令输出 JSON，方便解析。

### 搜索

```bash
node scripts/he.mjs search "盗梦空间"
node scripts/he.mjs search "三体" --type book
node scripts/he.mjs search "星际穿越" --type movie
```

### 添加记录

```bash
node scripts/he.mjs add --title "盗梦空间" --type movie --status watched --rating 9 --external-id 27205 --external-source tmdb
node scripts/he.mjs add --title "三体" --type book --status wishlist --external-id /works/OL45804W --external-source openlibrary
```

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
2. **添加**：用户说「想看这个」→ 执行 add，status=wishlist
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
