<template>
  <main class="app-shell">
    <header class="topbar">
      <div>
        <p class="eyebrow">TCM Brain Evidence Platform</p>
        <h1>中医脑病循证证据链系统</h1>
      </div>
      <div class="topbar-actions">
        <span class="api-pill">
          <Server :size="16" />
          {{ apiBase }}
        </span>
        <button class="ghost-button" type="button" title="刷新图谱" @click="loadGraph">
          <RefreshCw :size="18" />
          <span>刷新</span>
        </button>
      </div>
    </header>

    <section class="command-zone">
      <div class="question-panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">V2.0 智能入口</p>
            <h2>一框式问答</h2>
          </div>
          <div class="mode-switch" aria-label="工作模式">
            <button
              v-for="mode in modes"
              :key="mode"
              type="button"
              :class="{ active: activeMode === mode }"
              @click="activeMode = mode"
            >
              {{ mode }}
            </button>
          </div>
        </div>

        <form class="ask-form" @submit.prevent="handleAsk">
          <input v-model="question" type="text" placeholder="例如：恢复期气虚血瘀证用药证据如何？" />
          <button type="submit" :disabled="loading.ask">
            <Send :size="18" />
            <span>{{ loading.ask ? '解析中' : '提问' }}</span>
          </button>
        </form>

        <div class="answer-box">
          <p>{{ qa.answer }}</p>
          <div class="tag-row">
            <span v-for="tag in qa.parsedTags" :key="tag">{{ tag }}</span>
          </div>
          <div class="citation-row">
            <button v-for="cite in qa.citations" :key="cite" type="button" @click="toggleSelection(cite)">
              <BookOpen :size="15" />
              {{ cite }}
            </button>
          </div>
        </div>
      </div>

      <aside class="pipeline-panel">
        <p class="eyebrow">核心流程</p>
        <ol>
          <li v-for="step in pipeline" :key="step.name" :class="{ done: step.done }">
            <CheckCircle2 v-if="step.done" :size="18" />
            <Circle v-else :size="18" />
            <span>{{ step.name }}</span>
          </li>
        </ol>
      </aside>
    </section>

    <section class="workspace">
      <nav class="tabs" aria-label="功能模块">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" :size="17" />
          <span>{{ tab.label }}</span>
        </button>
      </nav>

      <section v-show="activeTab === 'search'" class="module-grid">
        <div class="filter-panel">
          <div class="section-heading compact">
            <h2>标签检索</h2>
            <button type="button" title="执行检索" @click="handleSearch">
              <Search :size="17" />
              <span>检索</span>
            </button>
          </div>

          <label v-for="field in filterFields" :key="field.key">
            <span>{{ field.label }}</span>
            <select v-model="filters[field.key]">
              <option v-for="option in field.options" :key="option">{{ option }}</option>
            </select>
          </label>

          <div class="backend-note">
            <PlugZap :size="18" />
            <p>后端接入：设置 <code>VITE_API_BASE_URL</code> 后，页面将请求真实 API。</p>
          </div>
        </div>

        <div class="literature-list">
          <div class="section-heading compact">
            <h2>匹配文献</h2>
            <span>{{ literature.length }} 篇</span>
          </div>

          <article v-for="item in literature" :key="item.id" class="paper-card">
            <div>
              <label class="check-line">
                <input
                  type="checkbox"
                  :checked="selectedIds.includes(item.id)"
                  @change="toggleSelection(item.id)"
                />
                <strong>{{ item.title }}</strong>
              </label>
              <p>{{ item.excerpt }}</p>
              <div class="meta-row">
                <span>{{ item.id }}</span>
                <span>{{ item.studyType }}</span>
                <span>{{ item.year }}</span>
              </div>
            </div>
            <button type="button" title="加入证据链" @click="toggleSelection(item.id)">
              <Plus :size="17" />
            </button>
          </article>

          <button class="wide-action" type="button" :disabled="!selectedIds.length" @click="handleBuildChain">
            <GitBranchPlus :size="18" />
            <span>生成可编辑证据链</span>
          </button>
        </div>
      </section>

      <section v-show="activeTab === 'chain'" class="chain-layout">
        <div class="section-heading compact">
          <h2>证据链编辑表格</h2>
          <button type="button" title="生成摘要" @click="handleSummary">
            <Sparkles :size="17" />
            <span>生成摘要</span>
          </button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>序</th>
                <th>证型</th>
                <th>治法</th>
                <th>方药</th>
                <th>疗效指标</th>
                <th>研究类型</th>
                <th>可信度</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in evidenceChain" :key="item.id">
                <td>{{ item.order }}</td>
                <td><input v-model="item.syndrome" /></td>
                <td><input v-model="item.therapy" /></td>
                <td><input v-model="item.formula" /></td>
                <td><input v-model="item.indicator" /></td>
                <td>{{ item.studyType }}</td>
                <td>{{ Math.round(item.confidence * 100) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-show="activeTab === 'graph'" class="graph-layout">
        <div class="graph-canvas">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line
              v-for="edge in graph.edges"
              :key="edge.join('-')"
              :x1="nodeById(edge[0])?.x"
              :y1="nodeById(edge[0])?.y"
              :x2="nodeById(edge[1])?.x"
              :y2="nodeById(edge[1])?.y"
            />
          </svg>
          <button
            v-for="node in graph.nodes"
            :key="node.id"
            type="button"
            class="graph-node"
            :class="node.group"
            :style="{ left: `${node.x}%`, top: `${node.y}%` }"
            @click="activeNode = node"
          >
            {{ node.id }}
          </button>
        </div>
        <aside class="node-detail">
          <p class="eyebrow">节点详情</p>
          <h2>{{ activeNode?.id || '缺血性脑卒中' }}</h2>
          <p>{{ nodeDescription }}</p>
        </aside>
      </section>

      <section v-show="activeTab === 'summary'" class="summary-layout">
        <div class="summary-controls">
          <label>
            <span>生成场景</span>
            <select v-model="summaryMode">
              <option>综述摘要</option>
              <option>课题申报证据说明</option>
              <option>证型用药规律总结</option>
            </select>
          </label>
          <button type="button" @click="handleSummary">
            <Sparkles :size="17" />
            <span>{{ loading.summary ? '生成中' : '重新生成' }}</span>
          </button>
        </div>
        <article class="summary-output">
          <p class="eyebrow">{{ summary.title }}</p>
          <h2>受约束 AI 生成结果</h2>
          <p>{{ summary.content }}</p>
        </article>
      </section>
    </section>
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  BookOpen,
  CheckCircle2,
  Circle,
  FileText,
  GitBranchPlus,
  Network,
  PlugZap,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Sparkles
} from 'lucide-vue-next'
import {
  askQuestion,
  buildEvidenceChain,
  generateSummary,
  getApiBase,
  getKnowledgeGraph,
  searchEvidence
} from './api'

const apiBase = getApiBase()
const modes = ['快速模式', '专家模式']
const activeMode = ref('快速模式')
const activeTab = ref('search')
const question = ref('恢复期气虚血瘀证用药证据如何？')
const selectedIds = ref(['PMID-IS-001'])
const literature = ref([])
const evidenceChain = ref([])
const graph = ref({ nodes: [], edges: [] })
const activeNode = ref(null)
const summaryMode = ref('综述摘要')
const summary = ref({
  title: '等待生成',
  content: '完成证据链编辑后，可生成带引用的科研摘要、课题申报说明或证型用药规律总结。'
})
const loading = reactive({ ask: false, summary: false })
const qa = reactive({
  answer: '输入自然语言问题后，系统会解析为结构化标签，并返回可回溯引用。',
  citations: [],
  parsedTags: ['缺血性脑卒中', '证型', '治法', '疗效指标']
})

const tabs = [
  { id: 'search', label: '证据检索', icon: Search },
  { id: 'chain', label: '证据链', icon: GitBranchPlus },
  { id: 'graph', label: '知识图谱', icon: Network },
  { id: 'summary', label: 'AI 摘要', icon: FileText }
]

const filters = reactive({
  stage: '全部',
  syndrome: '全部',
  therapy: '全部',
  formula: '全部'
})

const filterFields = [
  { key: 'stage', label: '病程阶段', options: ['全部', '急性期', '恢复期', '后遗症期'] },
  { key: 'syndrome', label: '证型', options: ['全部', '气虚血瘀', '风痰阻络', '瘀血阻络'] },
  { key: 'therapy', label: '治法', options: ['全部', '益气活血', '祛风化痰通络', '活血化瘀'] },
  { key: 'formula', label: '方药', options: ['全部', '补阳还五汤', '半夏白术天麻汤', '血府逐瘀汤'] }
]

const pipeline = computed(() => [
  { name: '检索', done: literature.value.length > 0 },
  { name: '勾选', done: selectedIds.value.length > 0 },
  { name: '生成证据链', done: evidenceChain.value.length > 0 },
  { name: '编辑确认', done: activeMode.value === '专家模式' || evidenceChain.value.length > 0 },
  { name: '生成摘要', done: summary.value.title !== '等待生成' }
])

const nodeDescription = computed(() => {
  const node = activeNode.value || graph.value.nodes[0]
  if (!node) return '暂无节点信息。'
  return `该节点属于 ${node.group} 层，可与文献来源、证据单元和摘要引用联动。后端接入后可通过 /api/graph 返回动态节点和边。`
})

function nodeById(id) {
  return graph.value.nodes.find((node) => node.id === id)
}

function toggleSelection(id) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id]
}

async function handleAsk() {
  loading.ask = true
  const result = await askQuestion(question.value)
  qa.answer = result.answer
  qa.citations = result.citations
  qa.parsedTags = result.parsedTags
  loading.ask = false
}

async function handleSearch() {
  literature.value = await searchEvidence(filters)
}

async function handleBuildChain() {
  evidenceChain.value = await buildEvidenceChain(selectedIds.value)
  activeTab.value = 'chain'
}

async function handleSummary() {
  loading.summary = true
  if (!evidenceChain.value.length) {
    evidenceChain.value = await buildEvidenceChain(selectedIds.value)
  }
  summary.value = await generateSummary(evidenceChain.value, summaryMode.value)
  loading.summary = false
  activeTab.value = 'summary'
}

async function loadGraph() {
  graph.value = await getKnowledgeGraph()
  activeNode.value = graph.value.nodes[0]
}

onMounted(async () => {
  await Promise.all([handleSearch(), loadGraph()])
  await handleBuildChain()
})
</script>
