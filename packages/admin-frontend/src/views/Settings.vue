<template>
  <AdminLayout>
    <h1 class="page-title">系统设置</h1>
    <div class="card settings-card">
      <h3>系统信息</h3>
      <div class="info-row">
        <span class="info-label">系统版本</span>
        <span>v1.0.0</span>
      </div>
      <div class="info-row">
        <span class="info-label">后端端口</span>
        <span>3002</span>
      </div>
      <div class="info-row">
        <span class="info-label">数据库</span>
        <span>SQLite (sql.js)</span>
      </div>
      <div class="info-row">
        <span class="info-label">AI模型</span>
        <span>讯飞星火 Spark</span>
      </div>
      <div class="info-row">
        <span class="info-label">知识库</span>
        <span>灵山胜境 · 拈花湾禅意小镇</span>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import AdminLayout from '../components/layout/AdminLayout.vue'
</script>

<style scoped>
.page-title { font-size: 24px; color: var(--primary-light); margin-bottom: 24px; }
.settings-card { max-width: 500px; }
.settings-card h3 { font-size: 16px; margin-bottom: 16px; }
.info-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);
  font-size: 14px;
}
.info-label { color: var(--text-muted); }
</style>
