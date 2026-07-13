<template>
  <header class="header">
    <div class="header-breadcrumb">
      <span>{{ currentTitle }}</span>
    </div>
    <button class="logout-btn" @click="logout">退出登录</button>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const titles = {
  Dashboard: '数据看板',
  KnowledgeBase: '知识库管理',
  DocEdit: '文档编辑',
  AvatarConfig: '数字人配置',
  SentimentReports: '游客舆情报告',
  Settings: '系统设置'
}

const currentTitle = computed(() => titles[route.name] || '管理后台')

function logout() {
  localStorage.removeItem('adminToken')
  router.push('/login')
}
</script>

<style scoped>
.header {
  height: 56px;
  background: var(--bg-card);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}
.header-breadcrumb {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
}
.logout-btn {
  padding: 6px 16px;
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 13px;
}
.logout-btn:hover { border-color: var(--accent); color: var(--accent); }
</style>
