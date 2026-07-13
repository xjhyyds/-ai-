<template>
  <AdminLayout>
    <h1 class="page-title">游客感受度报告</h1>

    <!-- Stats row -->
    <div class="stats-row">
      <div class="mini-stat" v-for="s in miniStats" :key="s.label">
        <div class="mini-value">{{ s.value }}</div>
        <div class="mini-label">{{ s.label }}</div>
      </div>
    </div>

    <!-- Row 1: Satisfaction + Keywords -->
    <div class="charts-row">
      <div class="chart-card card">
        <h3>满意度分布 (近30天)</h3>
        <div ref="sentimentChart" class="chart-box"></div>
      </div>
      <div class="chart-card card">
        <h3>游客关注热词</h3>
        <div ref="keywordChart" class="chart-box"></div>
      </div>
    </div>

    <!-- Row 2: Trend + Hourly -->
    <div class="charts-row">
      <div class="chart-card card">
        <h3>满意度趋势 (近30天)</h3>
        <div ref="trendChart" class="chart-box"></div>
      </div>
      <div class="chart-card card">
        <h3>时段访问分布 (近7天)</h3>
        <div ref="hourlyChart" class="chart-box"></div>
      </div>
    </div>

    <!-- Interaction Logs Table -->
    <div class="card" style="margin-top:20px">
      <div class="card-header">
        <h3>交互日志</h3>
        <div class="card-actions">
          <button class="btn-small" @click="exportCSV">导出CSV</button>
          <button class="btn-small" @click="loadLogs">刷新</button>
        </div>
      </div>
      <table class="logs-table">
        <thead>
          <tr>
            <th>时间</th>
            <th>用户提问</th>
            <th>回答摘要</th>
            <th>耗时</th>
            <th>评分</th>
            <th>类型</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in logs" :key="log.id">
            <td class="time-cell">{{ formatTime(log.created_at) }}</td>
            <td class="log-query" :title="log.query">{{ truncate(log.query, 30) }}</td>
            <td class="log-response" :title="log.response">{{ truncate(log.response, 40) }}</td>
            <td>{{ log.response_time_ms }}ms</td>
            <td>{{ log.rating ? '⭐'.repeat(Math.min(log.rating, 5)) : '-' }}</td>
            <td>{{ log.input_type === 'voice' ? '🎤语音' : '⌨文字' }}</td>
          </tr>
          <tr v-if="logs.length === 0">
            <td colspan="6" class="empty">暂无交互记录</td>
          </tr>
        </tbody>
      </table>
      <div class="pagination" v-if="totalPages > 1">
        <button :disabled="page <= 1" @click="page--; loadLogs()">上一页</button>
        <span>第 {{ page }} / {{ totalPages }} 页</span>
        <button :disabled="page >= totalPages" @click="page++; loadLogs()">下一页</button>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import * as echarts from 'echarts'
import AdminLayout from '../components/layout/AdminLayout.vue'
import { api } from '../services/api.js'

const sentimentChart = ref(null)
const keywordChart = ref(null)
const trendChart = ref(null)
const hourlyChart = ref(null)
const logs = ref([])
const page = ref(1)
const totalPages = ref(1)
const textColor = '#8b8fa3'

const miniStats = ref([
  { label: '平均满意度', value: '0' },
  { label: '总交互次数', value: '0' },
  { label: '正面评价率', value: '0%' },
  { label: '语音使用率', value: '0%' }
])

function formatTime(t) {
  if (!t) return '';
  return t.substring(5, 16).replace('T', ' ');
}
function truncate(s, n) { return s && s.length > n ? s.substring(0, n) + '...' : s || ''; }

async function loadLogs() {
  try {
    const data = await api.getLogs(page.value);
    logs.value = data.logs || [];
    totalPages.value = Math.ceil((data.total || 0) / (data.limit || 20));
  } catch (e) { console.error(e); }
}

function exportCSV() {
  window.open('/api/admin/analytics/export?type=logs&days=30', '_blank');
}

onMounted(async () => {
  let sentiment = null;
  try { sentiment = await api.getSentiment(); } catch (e) { console.error(e); }

  // Mini stats
  if (sentiment) {
    const total = sentiment.sentiment.reduce((s, i) => s + i.count, 0);
    const positive = sentiment.sentiment.filter(s => ['非常满意(5分)', '满意(4分)'].includes(s.label)).reduce((s, i) => s + i.count, 0);
    miniStats.value = [
      { label: '平均满意度', value: (sentiment.avgSatisfaction || 0).toFixed(1) + ' / 5' },
      { label: '总交互次数', value: total },
      { label: '正面评价率', value: total > 0 ? (positive / total * 100).toFixed(0) + '%' : '0%' },
      { label: '语音使用率', value: sentiment.inputTypes?.find(i => i.input_type === 'voice') ? (sentiment.inputTypes.find(i => i.input_type === 'voice').count / total * 100).toFixed(0) + '%' : '0%' }
    ];
  }

  // 1. Satisfaction Pie
  if (sentimentChart.value && sentiment) {
    const chart = echarts.init(sentimentChart.value);
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{
        type: 'pie', radius: ['45%', '75%'],
        data: sentiment.sentiment.filter(s => s.count > 0).map(s => ({ value: s.count, name: s.label, itemStyle: { color: s.color } })),
        label: { color: textColor, fontSize: 11 }
      }],
      backgroundColor: 'transparent'
    });
  }

  // 2. Keyword Bar Chart
  if (keywordChart.value && sentiment?.topKeywords) {
    const chart = echarts.init(keywordChart.value);
    const kws = sentiment.topKeywords.slice(0, 20).reverse();
    chart.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}: {c}次' },
      xAxis: { type: 'value', axisLabel: { color: textColor, fontSize: 10 } },
      yAxis: { type: 'category', data: kws.map(k => k.word), axisLabel: { color: textColor, fontSize: 11 } },
      series: [{
        type: 'bar', data: kws.map(k => k.count),
        itemStyle: { color: '#c9a96e', borderRadius: [0, 4, 4, 0] }
      }],
      grid: { top: 5, right: 30, bottom: 5, left: 90 },
      backgroundColor: 'transparent'
    });
  }

  // 3. Trend Chart
  if (trendChart.value && sentiment?.trend) {
    const chart = echarts.init(trendChart.value);
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['平均满意度', '正面', '负面'], textStyle: { color: textColor }, top: 0 },
      xAxis: { type: 'category', data: sentiment.trend.map(t => t.date), axisLabel: { color: textColor, fontSize: 10, rotate: 30 } },
      yAxis: [
        { type: 'value', name: '评分', min: 1, max: 5, axisLabel: { color: textColor } },
        { type: 'value', name: '数量', axisLabel: { color: textColor } }
      ],
      series: [
        { name: '平均满意度', type: 'line', data: sentiment.trend.map(t => t.avg_rating), smooth: true, lineStyle: { color: '#c9a96e' }, itemStyle: { color: '#c9a96e' } },
        { name: '正面', type: 'bar', yAxisIndex: 1, data: sentiment.trend.map(t => t.positive), itemStyle: { color: '#52c41a', borderRadius: [4,4,0,0] } },
        { name: '负面', type: 'bar', yAxisIndex: 1, data: sentiment.trend.map(t => t.negative), itemStyle: { color: '#f5222d', borderRadius: [4,4,0,0] } }
      ],
      grid: { top: 40, right: 60, bottom: 50, left: 60 },
      backgroundColor: 'transparent'
    });
  }

  // 4. Hourly Chart
  if (hourlyChart.value && sentiment?.hourly) {
    const chart = echarts.init(hourlyChart.value);
    const hours = Array.from({length: 24}, (_, i) => {
      const h = sentiment.hourly.find(h => h.hour === i);
      return h ? h.count : 0;
    });
    chart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: Array.from({length: 24}, (_, i) => i + ':00'), axisLabel: { color: textColor, fontSize: 10 } },
      yAxis: { type: 'value', axisLabel: { color: textColor } },
      series: [{
        type: 'bar', data: hours,
        itemStyle: { color: '#c9a96e', borderRadius: [4, 4, 0, 0] }
      }],
      grid: { top: 10, right: 20, bottom: 30, left: 40 },
      backgroundColor: 'transparent'
    });
  }

  await loadLogs();
});
</script>

<style scoped>
.page-title { font-size: 24px; color: var(--primary-light); margin-bottom: 24px; }
.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
.mini-stat { background: var(--bg-card); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 16px 20px; text-align: center; }
.mini-value { font-size: 22px; font-weight: 700; color: var(--primary-light); }
.mini-label { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
.charts-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 24px; }
.chart-card { flex: 1; }
.chart-card h3 { font-size: 15px; color: var(--text); margin-bottom: 16px; }
.chart-box { height: 320px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.card-header h3 { margin: 0; }
.card-actions { display: flex; gap: 8px; }
.btn-small { padding: 6px 14px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text); font-size: 12px; cursor: pointer; }
.btn-small:hover { border-color: var(--primary); }
.logs-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.logs-table th { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border); color: var(--text-muted); font-weight: 500; }
.logs-table td { padding: 10px 8px; border-bottom: 1px solid rgba(255,255,255,0.04); color: var(--text); }
.time-cell { white-space: nowrap; color: var(--text-muted) !important; font-size: 12px; }
.log-query, .log-response { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.empty { text-align: center; color: var(--text-muted); padding: 40px !important; }
.pagination { display: flex; align-items: center; justify-content: center; gap: 16px; margin-top: 16px; }
.pagination button { padding: 6px 16px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text); cursor: pointer; }
.pagination button:disabled { opacity: 0.4; cursor: not-allowed; }
@media (max-width: 1200px) { .stats-row { grid-template-columns: repeat(2, 1fr); } .charts-row { grid-template-columns: 1fr; } }
</style>
