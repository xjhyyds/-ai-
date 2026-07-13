<template>
  <aside class="sidebar">
    <div class="sidebar-logo">
      <svg viewBox="0 0 36 36" width="32" height="32">
        <defs>
          <linearGradient id="sbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#e0c78a"/>
            <stop offset="100%" style="stop-color:#c9a96e"/>
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="16" fill="none" stroke="url(#sbGrad)" stroke-width="1.2"/>
        <rect x="10" y="8" width="16" height="20" rx="2" fill="none" stroke="url(#sbGrad)" stroke-width="1.2"/>
        <line x1="10" y1="12" x2="26" y2="12" stroke="url(#sbGrad)" stroke-width="0.6" opacity="0.4"/>
        <line x1="10" y1="16" x2="26" y2="16" stroke="url(#sbGrad)" stroke-width="0.6" opacity="0.4"/>
        <line x1="10" y1="20" x2="22" y2="20" stroke="url(#sbGrad)" stroke-width="0.6" opacity="0.4"/>
        <circle cx="14" cy="22" r="1.5" fill="url(#sbGrad)" opacity="0.5"/>
        <rect x="16" y="21" width="6" height="2" rx="1" fill="url(#sbGrad)" opacity="0.3"/>
      </svg>
      <span class="logo-title">管理后台</span>
    </div>
    <nav class="sidebar-nav">
      <router-link v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
        <span class="nav-icon">{{ item.icon }}</span>
        <span class="nav-label">{{ item.label }}</span>
      </router-link>
    </nav>
    <div class="sidebar-footer">
      <span class="version">v1.0</span>
    </div>
  </aside>
</template>

<script setup>
const navItems = [
  { path: '/', label: '数据看板', icon: '📊' },
  { path: '/knowledge', label: '知识库管理', icon: '📚' },
  { path: '/avatar', label: '数字人配置', icon: '🎭' },
  { path: '/sentiment', label: '游客舆情', icon: '💬' },
  { path: '/settings', label: '系统设置', icon: '⚙️' }
]
</script>

<style scoped>
.sidebar {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: 240px;
  background: linear-gradient(180deg, var(--bg-card) 0%, rgba(19,24,64,0.9) 100%);
  border-right: 1px solid rgba(201,169,110,0.1);
  display: flex;
  flex-direction: column;
  z-index: 100;
}
.sidebar-logo {
  padding: 24px 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid rgba(201,169,110,0.1);
}
.logo-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--primary-light);
  letter-spacing: 1px;
}
.sidebar-nav {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
  text-decoration: none;
}
.nav-item:hover {
  background: rgba(201,169,110,0.06);
  color: var(--text);
}
.nav-item.router-link-active {
  background: linear-gradient(135deg, rgba(201,169,110,0.12), rgba(201,169,110,0.04));
  color: var(--primary-light);
  box-shadow: inset 2px 0 0 var(--primary);
}
.nav-icon { font-size: 18px; width: 24px; text-align: center; }
.nav-label { flex: 1; }
.sidebar-footer {
  padding: 16px 20px;
  border-top: 1px solid rgba(255,255,255,0.05);
  text-align: center;
}
.version {
  font-size: 12px;
  color: var(--text-muted);
  opacity: 0.4;
}
</style>
