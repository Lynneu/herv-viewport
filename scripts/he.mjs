#!/usr/bin/env node

/**
 * 禾 · 媒体记录 CLI（Skill 内嵌版）
 *
 * 零依赖：仅需 Node.js 18+（内置 fetch）
 * 所有请求通过 https://herv.me/api/* 代理
 * API 密钥存储在本地 ~/.he/config.json
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { homedir } from 'os'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

// ===== 配置 =====

const API_BASE = 'https://herv.me/api'
const CONFIG_PATH = join(homedir(), '.he', 'config.json')

// ===== 工具函数 =====

function getConfig() {
  if (existsSync(CONFIG_PATH)) {
    try {
      return JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'))
    } catch {}
  }
  return {}
}

function saveConfig(config) {
  const dir = dirname(CONFIG_PATH)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
}

function getApiKey() {
  const config = getConfig()
  return config.api_key || ''
}

async function apiRequest(path, options = {}) {
  const apiKey = getApiKey()
  const headers = {
    'Content-Type': 'application/json',
    ...(apiKey ? { 'X-API-Key': apiKey } : {}),
    ...options.headers,
  }
  try {
    const url = `${API_BASE}${path}`
    const resp = await fetch(url, { ...options, headers })
    const data = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }))
    return data
  } catch (e) {
    return { error: e.message || '网络请求失败' }
  }
}

function parseArgs(argv) {
  const args = {}
  const positional = []
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--')) {
      const key = arg.slice(2).replace(/-/g, '_')
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        args[key] = next
        i++
      } else {
        args[key] = true
      }
    } else {
      positional.push(arg)
    }
  }
  return { args, positional }
}

// ===== 命令实现 =====

async function cmdSetkey(positional) {
  const apiKey = positional[0]
  if (!apiKey) {
    console.log(JSON.stringify({ error: '请提供 API Key: he setkey <your-api-key>' }))
    return
  }
  saveConfig({ api_key: apiKey })
  console.log(JSON.stringify({ success: true, message: 'API Key 已保存' }))
}

async function cmdWhoami() {
  const result = await apiRequest('/whoami')
  console.log(JSON.stringify(result))
}

async function cmdSearch(positional, args) {
  const q = positional[0]
  if (!q) {
    console.log(JSON.stringify({ error: '请提供搜索关键词: he search "关键词"' }))
    return
  }
  const params = new URLSearchParams({ q })
  if (args.type) params.set('type', args.type)
  const result = await apiRequest(`/search?${params}`)
  console.log(JSON.stringify(result))
}

async function cmdAdd(positional, args) {
  if (!args.title) {
    console.log(JSON.stringify({ error: '缺少必填参数: --title' }))
    return
  }
  if (!args.type) {
    console.log(JSON.stringify({ error: '缺少必填参数: --type (movie/tv/book)' }))
    return
  }
  if (!args.status) {
    console.log(JSON.stringify({ error: '缺少必填参数: --status (watched/wishlist)' }))
    return
  }
  const body = {
    title: args.title,
    type: args.type,
    status: args.status,
    rating: args.rating ? parseInt(args.rating) : 0,
    review: args.review || '',
    cover_url: args.cover_url || '',
    overview: args.overview || '',
    external_id: args.external_id || null,
    external_source: args.external_source || null,
    tags: args.tags ? args.tags.split(',').map(t => t.trim()) : [],
    watched_date: args.watched_date || new Date().toISOString().slice(0, 10),
  }
  const result = await apiRequest('/records', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  console.log(JSON.stringify(result))
}

async function cmdList(positional, args) {
  const params = new URLSearchParams()
  if (args.status) params.set('status', `eq.${args.status}`)
  if (args.type) params.set('type', `eq.${args.type}`)
  params.set('order', 'created_at.desc')
  params.set('limit', '50')
  const result = await apiRequest(`/records?${params}`)
  console.log(JSON.stringify(result))
}

async function cmdUpdate(positional, args) {
  const id = positional[0]
  if (!id) {
    console.log(JSON.stringify({ error: '请提供记录 ID: he update <id>' }))
    return
  }
  const body = {}
  if (args.rating) body.rating = parseInt(args.rating)
  if (args.review !== undefined) body.review = args.review
  if (args.status) body.status = args.status
  if (args.title) body.title = args.title
  if (args.cover_url) body.cover_url = args.cover_url
  if (args.overview !== undefined) body.overview = args.overview
  if (args.watched_date) body.watched_date = args.watched_date
  if (args.tags) body.tags = args.tags.split(',').map(t => t.trim())

  const params = new URLSearchParams({ id: `eq.${id}` })
  const result = await apiRequest(`/records?${params}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
  console.log(JSON.stringify(result))
}

async function cmdDelete(positional) {
  const id = positional[0]
  if (!id) {
    console.log(JSON.stringify({ error: '请提供记录 ID: he delete <id>' }))
    return
  }
  const params = new URLSearchParams({ id: `eq.${id}` })
  const result = await apiRequest(`/records?${params}`, {
    method: 'DELETE',
  })
  console.log(JSON.stringify(result))
}

async function cmdTrending(positional, args) {
  const type = args.type || 'movie'
  const result = await apiRequest(`/tmdb/trending/${type}/week`, {
    headers: {},
  })
  // 简化输出：只取前 10 条
  if (result.results) {
    const top = result.results.slice(0, 10).map(item => ({
      title: item.title || item.name || '未知',
      type,
      year: (item.release_date || item.first_air_date || '').slice(0, 4),
      overview: item.overview || '',
      cover_url: item.poster_path ? `https://image.tmdb.org/t/p/w300${item.poster_path}` : '',
      external_id: String(item.id),
      external_source: 'tmdb',
      vote_average: item.vote_average || 0,
    }))
    console.log(JSON.stringify(top))
  } else {
    console.log(JSON.stringify(result))
  }
}

// ===== 主入口 =====

const { args, positional } = parseArgs(process.argv.slice(2))
const command = positional[0] || ''
const rest = positional.slice(1)

switch (command) {
  case 'setkey':   await cmdSetkey(rest); break
  case 'whoami':   await cmdWhoami(); break
  case 'search':   await cmdSearch(rest, args); break
  case 'add':      await cmdAdd(rest, args); break
  case 'list':     await cmdList(rest, args); break
  case 'update':   await cmdUpdate(rest, args); break
  case 'delete':   await cmdDelete(rest); break
  case 'trending': await cmdTrending(rest, args); break
  default:
    console.log(JSON.stringify({
      error: `未知命令: ${command}`,
      available: ['setkey', 'whoami', 'search', 'add', 'list', 'update', 'delete', 'trending'],
    }))
}
