<template>
  <AdminLayout>
    <h1 class="page-title">数据看板</h1>

    <!-- Platform Stats -->
    <div class="stats-grid">
      <div class="stat-card" v-for="s in stats" :key="s.label">
        <div class="stat-icon" :style="{ background: s.bg }">{{ s.icon }}</div>
        <div class="stat-info">
          <div class="stat-value">{{ s.value }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>
    </div>

    <!-- Monthly Trend -->
    <div class="chart-card card">
      <h3>月服务量趋势 (全景区数据)</h3>
      <div ref="serviceChart" class="chart-box"></div>
    </div>

    <!-- Row: Satisfaction + Demographics -->
    <div class="charts-row">
      <div class="chart-card card">
        <h3>满意度分布</h3>
        <div ref="satisfactionChart" class="chart-box"></div>
      </div>
      <div class="chart-card card">
        <h3>游客年龄分布</h3>
        <div ref="ageChart" class="chart-box"></div>
      </div>
    </div>

    <!-- Row: Attraction Types + Cost -->
    <div class="charts-row">
      <div class="chart-card card" style="grid-column: span 2">
        <h3>景区类型对比 (按游客量)</h3>
        <div ref="typeChart" class="chart-box"></div>
      </div>
    </div>

    <!-- Row: Cost + Gender -->
    <div class="charts-row">
      <div class="chart-card card">
        <h3>消费构成</h3>
        <div ref="costChart" class="chart-box"></div>
      </div>
      <div class="chart-card card">
        <h3>游客性别分布</h3>
        <div ref="genderChart" class="chart-box"></div>
      </div>
    </div>

    <!-- Hot Questions -->
    <div class="chart-card card">
      <h3>热门问题 Top 10</h3>
      <div ref="hotQuestionsChart" class="chart-box"></div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import * as echarts from 'echarts'
import AdminLayout from '../components/layout/AdminLayout.vue'
import { api } from '../services/api.js'

const stats = ref([
  { label: '今日服务人次', value: '0', icon: '📃', bg: 'rgba(24,144,255,0.12)' },
  { label: '本周服务人次', value: '0', icon: '📱', bg: 'rgba(82,196,26,0.12)' },
  { label: '平均满意度', value: '0', icon: '⭐', bg: 'rgba(250,173,20,0.12)' },
  { label: '注册用户数', value: '0', icon: '👁', bg: 'rgba(201,169,110,0.12)' }
])

const serviceChart = ref(null)
const satisfactionChart = ref(null)
const ageChart = ref(null)
const typeChart = ref(null)
const costChart = ref(null)
const genderChart = ref(null)
const hotQuestionsChart = ref(null)

const textColor = '#8b8fa3'

onMounted(async () => {
  // Platform stats from DB
  try {
    const overview = await api.getOverview()
    stats.value[0].value = overview.todayServiceCount
    stats.value[1].value = overview.weeklyServiceCount
    stats.value[2].value = overview.avgSatisfaction
    stats.value[3].value = overview.totalUsers
  } catch (e) { console.error('Dashboard API error:', e) }

  // Load analytics from competition data
  let analytics = null
  try {
    analytics = await api.getAnalyticsOverview()
  } catch (e) { console.error('Dashboard API error:', e) }

  // --- Monthly Trend Chart ---
  if (serviceChart.value) {
    const chart = echarts.init(serviceChart.value)
    const months = analytics?.monthly?.map(m => m.month) || []
    const visits = analytics?.monthly?.map(m => m.visits) || []
    const satisfaction = analytics?.monthly?.map(m => parseFloat(m.avgSatisfaction)) || []
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['游客量', '满意度'], textStyle: { color: textColor }, top: 0 },
      xAxis: { type: 'category', data: months, axisLabel: { color: textColor, fontSize: 11 } },
      yAxis: [
        { type: 'value', name: '游客量', axisLabel: { color: textColor }, nameTextStyle: { color: textColor } },
        { type: 'value', name: '满意度', min: 3, max: 5, axisLabel: { color: textColor }, nameTextStyle: { color: textColor } }
      ],
      series: [
        { name: '游客量', data: visits, type: 'bar', itemStyle: { color: '#c9a96e', borderRadius: [4, 4, 0, 0] } },
        { name: '满意度', data: satisfaction, type: 'line', yAxisIndex: 1, smooth: true, lineStyle: { color: '#52c41a' }, itemStyle: { color: '#52c41a' } }
      ],
      grid: { top: 40, right: 60, bottom: 30, left: 60 },
      backgroundColor: 'transparent'
    })
  }

  // --- Satisfaction Pie ---
  if (satisfactionChart.value) {
    const chart = echarts.init(satisfactionChart.value)
    const satData = analytics?.overall?.satDist
    const pieData = satData ? [
      { value: satData['5'], name: '非常满意(5分)', itemStyle: { color: '#52c41a' } },
      { value: satData['4'], name: '满意(4分)', itemStyle: { color: '#1890ff' } },
      { value: satData['3'], name: '一般(3分)', itemStyle: { color: '#faad14' } },
      { value: satData['2'], name: '不满意(2分)', itemStyle: { color: '#ff7a45' } }
    ] : [{ value: 1, name: '暂无数据', itemStyle: { color: '#333' } }]
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{ type: 'pie', radius: ['45%', '75%'], data: pieData, label: { color: textColor, fontSize: 11 } }],
      backgroundColor: 'transparent'
    })
  }

  // --- Age Distribution ---
  if (ageChart.value) {
    const chart = echarts.init(ageChart.value)
    const ages = analytics?.overall?.ageGroups
    const ageData = ages ? [
      { name: '18-25岁', value: ages['18-25'] },
      { name: '26-35岁', value: ages['26-35'] },
      { name: '36-45岁', value: ages['36-45'] },
      { name: '46-55岁', value: ages['46-55'] },
      { name: '56岁以上', value: ages['56+'] }
    ] : []
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{
        type: 'pie', radius: ['45%', '75%'],
        data: ageData,
        label: { color: textColor, fontSize: 10 },
        itemStyle: { borderRadius: 4 }
      }],
      backgroundColor: 'transparent'
    })
  }

  // --- Attraction Type Bar Chart ---
  if (typeChart.value) {
    const chart = echarts.init(typeChart.value)
    const types = analytics?.overall?.typeStats || []
    chart.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'category', data: types.map(t => t.name).reverse(), axisLabel: { color: textColor, fontSize: 10, rotate: 20 } },
      yAxis: { type: 'value', name: '游客量', axisLabel: { color: textColor } },
      series: [{
        data: types.map(t => t.count).reverse(), type: 'bar',
        itemStyle: { color: '#c9a96e', borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', color: textColor, fontSize: 10 }
      }],
      grid: { top: 10, right: 80, bottom: 60, left: 60 },
      backgroundColor: 'transparent'
    })
  }

  // --- Cost Composition ---
  if (costChart.value) {
    const chart = echarts.init(costChart.value)
    const cost = analytics?.overall?.costComposition
    const costData = cost ? [
      { value: parseFloat(cost.ticket), name: '门票', itemStyle: { color: '#c9a96e' } },
      { value: parseFloat(cost.food), name: '餐饮', itemStyle: { color: '#52c41a' } },
      { value: parseFloat(cost.shopping), name: '购物', itemStyle: { color: '#1890ff' } },
      { value: parseFloat(cost.transport), name: '交通', itemStyle: { color: '#faad14' } },
      { value: parseFloat(cost.entertainment), name: '娱乐', itemStyle: { color: '#ff7a45' } }
    ] : []
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
      series: [{ type: 'pie', radius: ['45%', '75%'], data: costData, label: { color: textColor, fontSize: 11 } }],
      backgroundColor: 'transparent'
    })
  }

  // --- Gender Distribution ---
  if (genderChart.value) {
    const chart = echarts.init(genderChart.value)
    const gender = analytics?.overall?.genderDist
    const genderData = gender ? [
      { value: gender['男'], name: '男性', itemStyle: { color: '#1890ff' } },
      { value: gender['女'], name: '女性', itemStyle: { color: '#ff7a45' } }
    ] : []
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{ type: 'pie', radius: ['50%', '78%'], data: genderData, label: { color: textColor, fontSize: 12 } }],
      backgroundColor: 'transparent'
    })
  }

  // --- Hot Questions ---
  if (hotQuestionsChart.value) {
    const chart = echarts.init(hotQuestionsChart.value)
    try {
      const { questions } = await api.getHotQuestions()
      const top10 = questions.slice(0, 10)
      chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        xAxis: { type: 'value', axisLabel: { color: textColor } },
        yAxis: { type: 'category', data: top10.map(q => q.query.length > 20 ? q.query.substring(0, 20) + '...' : q.query).reverse(), axisLabel: { color: textColor, fontSize: 11 } },
        series: [{ data: top10.map(q => q.count).reverse(), type: 'bar', itemStyle: { color: '#c9a96e', borderRadius: [0, 4, 4, 0] } }],
        grid: { top: 10, right: 20, bottom: 20, left: 100 },
        backgroundColor: 'transparent'
      })
    } catch (e) {
      console.error('Hot questions API error:', e)
      chart.setOption({
        title: { text: '暂无数据', left: 'center', top: 'center', textStyle: { color: '#8b8fa3', fontSize: 14 } }
      })
    }
  }
})
</script>

<style scoped>
.page-title { font-size: 24px; color: var(--primary-light); margin-bottom: 24px; }
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}
.stat-card {
  background: linear-gradient(145deg, var(--bg-card), rgba(19,24,64,0.6));
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  transition: all 0.3s;
}
.stat-card:hover {
  border-color: rgba(201,169,110,0.2);
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(0,0,0,0.3);
}
.stat-icon {
  width: 52px; height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}
.stat-value { font-size: 28px; font-weight: 800; color: var(--text); line-height: 1.2; }
.stat-label { font-size: 13px; color: var(--text-muted); margin-top: 2px; }
.charts-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}
.chart-card { margin-bottom: 24px; }
.chart-card h3 { font-size: 16px; color: var(--text); margin-bottom: 16px; }
.chart-box { height: 320px; }
@media (max-width: 1200px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .charts-row { grid-template-columns: 1fr; }
}
</style>
