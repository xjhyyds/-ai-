<template>
  <nav class="navbar">
    <div class="nav-bg"></div>
    <div class="nav-inner container">
      <router-link to="/" class="logo">
        <div class="logo-icon">
          <svg viewBox="0 0 40 40" width="36" height="36">
            <defs>
              <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#e0c78a"/>
                <stop offset="100%" style="stop-color:#c9a96e"/>
              </linearGradient>
            </defs>
            <circle cx="20" cy="20" r="18" fill="none" stroke="url(#logoGrad)" stroke-width="1.5"/>
            <path d="M20 6 L24 14 L20 12 L16 14 Z" fill="url(#logoGrad)" opacity="0.9"/>
            <rect x="12" y="14" width="16" height="14" rx="2" fill="none" stroke="url(#logoGrad)" stroke-width="1.2"/>
            <line x1="15" y1="19" x2="25" y2="19" stroke="url(#logoGrad)" stroke-width="0.8" opacity="0.5"/>
            <line x1="15" y1="22" x2="25" y2="22" stroke="url(#logoGrad)" stroke-width="0.8" opacity="0.5"/>
          </svg>
        </div>
        <span class="logo-text">灵山<span class="logo-highlight">导览</span></span>
      </router-link>
      <div class="nav-links">
        <router-link to="/" class="nav-link"><span class="nav-icon">🏠</span> 首页</router-link>
        <router-link to="/chat" class="nav-link" v-if="auth.isLoggedIn"><span class="nav-icon">💬</span> 智能导览</router-link>
        <router-link to="/routes" class="nav-link"><span class="nav-icon">🗺️</span> 游览路线</router-link>
      </div>
      <div class="nav-actions">
        <template v-if="auth.isLoggedIn">
          <router-link to="/profile" class="user-btn">
            <span class="avatar-dot"></span>
            {{ auth.user?.username || '用户' }}
          </router-link>
          <button class="btn-outline-sm" @click="handleLogout">退出</button>
        </template>
        <template v-else>
          <router-link to="/login" class="btn-outline-sm">登录</router-link>
          <router-link to="/register" class="btn-primary-sm">注册</router-link>
        </template>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { useAuthStore } from '../../stores/auth.js'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()

function handleLogout() {
  auth.logout()
  router.push('/')
}
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  height: 64px;
}
.nav-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10,14,39,0.98) 0%, rgba(10,14,39,0.88) 100%);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(201,169,110,0.12);
}
.nav-inner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
}
.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}
.logo-icon { display: flex; }
.logo-text {
  font-size: 20px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: 1px;
}
.logo-highlight { color: var(--primary-light); }
.nav-links { display: flex; gap: 4px; }
.nav-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  color: var(--text-muted);
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.25s;
  text-decoration: none;
}
.nav-link:hover {
  color: var(--primary-light);
  background: rgba(201,169,110,0.08);
}
.nav-link.router-link-active {
  color: var(--primary-light);
  background: rgba(201,169,110,0.12);
}
.nav-icon { font-size: 15px; }
.nav-actions { display: flex; gap: 10px; align-items: center; }
.user-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(201,169,110,0.08);
  border: 1px solid rgba(201,169,110,0.2);
  border-radius: 20px;
  color: var(--primary-light);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.2s;
}
.user-btn:hover { background: rgba(201,169,110,0.15); }
.avatar-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 6px var(--success);
}
.btn-primary-sm {
  padding: 8px 20px;
  background: linear-gradient(135deg, var(--primary-dark), var(--primary));
  color: #fff;
  border-radius: 20px;
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.25s;
}
.btn-primary-sm:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(201,169,110,0.35);
}
.btn-outline-sm {
  padding: 8px 20px;
  background: transparent;
  color: var(--text-muted);
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 20px;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s;
}
.btn-outline-sm:hover {
  border-color: var(--primary);
  color: var(--primary-light);
}
@media (max-width: 768px) {
  .nav-links { display: none; }
  .logo-text { font-size: 16px; }
}
</style>
