<template>
  <AdminLayout>
    <h1 class="page-title">文档编辑</h1>
    <p class="page-desc">文档ID: {{ $route.params.id }}</p>
    <div class="card" style="margin-top:16px">
      <p style="color:var(--text-muted)">文档编辑功能将在 Phase 2 (RAG) 中实现，届时将支持文本编辑、分块预览和重新索引。</p>
    </div>
  </AdminLayout>
</template>

<script setup>
import AdminLayout from '../components/layout/AdminLayout.vue'
</script>

<style scoped>
.page-title { font-size: 24px; color: var(--primary-light); margin-bottom: 8px; }
.page-desc { color: var(--text-muted); }
</style>
