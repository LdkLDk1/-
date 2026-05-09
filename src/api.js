const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

const mockLiterature = [
  {
    id: 'PMID-IS-001',
    title: '补阳还五汤联合常规治疗对缺血性脑卒中恢复期气虚血瘀证的疗效观察',
    year: 2023,
    studyType: 'RCT',
    syndrome: '气虚血瘀',
    therapy: '益气活血',
    formula: '补阳还五汤',
    indicator: 'NIHSS 评分',
    stage: '恢复期',
    source: '中国中西医结合杂志',
    excerpt: '治疗组在神经功能缺损评分改善方面优于对照组，差异具有统计学意义。'
  },
  {
    id: 'PMID-IS-002',
    title: '风痰阻络型急性缺血性脑卒中中医综合方案的临床研究',
    year: 2022,
    studyType: '队列研究',
    syndrome: '风痰阻络',
    therapy: '祛风化痰通络',
    formula: '半夏白术天麻汤',
    indicator: 'mRS 评分',
    stage: '急性期',
    source: '中医脑病研究',
    excerpt: '综合干预后 90 天 mRS 评分分布较基线改善，提示功能预后获益。'
  },
  {
    id: 'PMID-IS-003',
    title: '活血化瘀法治疗缺血性卒中后认知障碍的系统评价',
    year: 2024,
    studyType: '系统评价',
    syndrome: '瘀血阻络',
    therapy: '活血化瘀',
    formula: '血府逐瘀汤',
    indicator: 'MoCA 评分',
    stage: '后遗症期',
    source: '循证中医药',
    excerpt: '纳入研究提示活血化瘀类方药对认知量表改善具有潜在优势，但证据质量需提升。'
  }
]

const mockGraph = {
  nodes: [
    { id: '缺血性脑卒中', group: 'disease', x: 44, y: 48 },
    { id: '气虚血瘀', group: 'syndrome', x: 28, y: 25 },
    { id: '风痰阻络', group: 'syndrome', x: 62, y: 22 },
    { id: '益气活血', group: 'therapy', x: 18, y: 56 },
    { id: '补阳还五汤', group: 'formula', x: 35, y: 76 },
    { id: 'NIHSS 评分', group: 'indicator', x: 72, y: 61 },
    { id: 'RCT', group: 'study', x: 58, y: 82 }
  ],
  edges: [
    ['缺血性脑卒中', '气虚血瘀'],
    ['缺血性脑卒中', '风痰阻络'],
    ['气虚血瘀', '益气活血'],
    ['益气活血', '补阳还五汤'],
    ['补阳还五汤', 'NIHSS 评分'],
    ['NIHSS 评分', 'RCT']
  ]
}

const pause = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

async function request(path, options = {}) {
  if (!API_BASE) return null

  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  })

  if (!response.ok) {
    throw new Error(`API ${path} returned ${response.status}`)
  }

  return response.json()
}

export function getApiBase() {
  return API_BASE || 'mock://local-demo'
}

export async function askQuestion(question) {
  const payload = { question }
  const data = await request('/api/qa', {
    method: 'POST',
    body: JSON.stringify(payload)
  }).catch(() => null)

  if (data) return data
  await pause(420)

  return {
    answer:
      '围绕缺血性脑卒中恢复期气虚血瘀证，现有证据更集中于益气活血法及补阳还五汤类方药，可优先查看 RCT 与系统评价证据。',
    citations: ['PMID-IS-001', 'PMID-IS-003'],
    parsedTags: ['缺血性脑卒中', '恢复期', '气虚血瘀', '益气活血']
  }
}

export async function searchEvidence(filters) {
  const data = await request('/api/evidence/search', {
    method: 'POST',
    body: JSON.stringify(filters)
  }).catch(() => null)

  if (data) return data
  await pause(360)

  return mockLiterature.filter((item) => {
    return Object.entries(filters).every(([key, value]) => {
      if (!value || value === '全部') return true
      return item[key] === value
    })
  })
}

export async function buildEvidenceChain(selectedIds) {
  const data = await request('/api/evidence-chain', {
    method: 'POST',
    body: JSON.stringify({ selectedIds })
  }).catch(() => null)

  if (data) return data
  await pause(300)

  return mockLiterature
    .filter((item) => selectedIds.includes(item.id))
    .map((item, index) => ({ ...item, order: index + 1, confidence: 0.82 + index * 0.04 }))
}

export async function getKnowledgeGraph() {
  const data = await request('/api/graph').catch(() => null)
  if (data) return data
  await pause(220)
  return mockGraph
}

export async function generateSummary(chain, mode) {
  const data = await request('/api/summary', {
    method: 'POST',
    body: JSON.stringify({ chain, mode })
  }).catch(() => null)

  if (data) return data
  await pause(480)

  const refs = chain.map((item) => `[${item.id}]`).join('、')
  return {
    title: mode,
    content: `基于已确认的 ${chain.length} 条证据单元，缺血性脑卒中相关研究显示，中医证型多聚焦于气虚血瘀、风痰阻络与瘀血阻络。治疗策略以益气活血、祛风化痰通络和活血化瘀为主，常见方药包括补阳还五汤、半夏白术天麻汤及血府逐瘀汤。主要评价指标覆盖 NIHSS、mRS 与 MoCA，适合继续开展可追溯的证型-治法-方药-疗效指标分析。引用来源：${refs || '暂无已选证据'}。`
  }
}
