<template>
  <div class="auth-page">
    <div class="auth-bg">
      <div class="bg-orb orb-1"></div>
      <div class="bg-orb orb-2"></div>
      <div class="bg-orb orb-3"></div>
    </div>

    <div class="auth-card">
      <div class="auth-header">
        <div class="auth-icon">
          <svg viewBox="0 0 40 40" width="48" height="48">
            <defs>
              <linearGradient id="authGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#e0c78a"/>
                <stop offset="100%" style="stop-color:#c9a96e"/>
              </linearGradient>
            </defs>
            <circle cx="20" cy="20" r="18" fill="none" stroke="url(#authGrad)" stroke-width="1.2"/>
            <path d="M20 8 L24 16 L20 14 L16 16 Z" fill="url(#authGrad)" opacity="0.9"/>
            <rect x="13" y="16" width="14" height="12" rx="2" fill="none" stroke="url(#authGrad)" stroke-width="1"/>
          </svg>
        </div>
        <h2>{{ isLogin ? '欢迎回来' : '创建账号' }}</h2>
        <p class="auth-sub">{{ isLogin ? '登录灵山导览，开启智慧之旅' : '注册加入，探索灵山胜境' }}</p>
      </div>

      <form @submit.prevent="$emit('submit', { username, password, confirmPassword })">
        <div class="form-group">
          <label>用户名</label>
          <div class="input-wrapper">
            <span class="input-icon">👁</span>
            <input v-model="username" type="text" placeholder="请输入用户名" required />
          </div>
        </div>

        <div class="form-group">
          <label>密码</label>
          <div class="input-wrapper">
            <span class="input-icon">🔀</span>
            <input v-model="password" type="password" placeholder="请输入密码" required />
          </div>
        </div>

        <div v-if="!isLogin" class="form-group">
          <label>确认密码</label>
          <div class="input-wrapper">
            <span class="input-icon">🔀</span>
            <input v-model="confirmPassword" type="password" placeholder="请再次输入密码" required />
          </div>
        </div>

        <p v-if="error" class="error">{{ error }}</p>

        <button type="submit" class="btn-primary btn-block" :disabled="loading">
          <span v-if="loading" class="btn-loading">
            <span class="spinner"></span> {{ isLogin ? '登录中...' : '注册中...' }}
          </span>
          <span v-else>{{ isLogin ? '登 录' : '注 册' }}</span>
        </button>
      </form>

      <p class="auth-redirect">
        <template v-if="isLogin">
          还没有账号？<router-link to="/register">立即注册 →</router-link>
        </template>
        <template v-else>
          已有账号？<router-link to="/login">返回登录 →</router-link>
        </template>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  isLogin: { type: Boolean, default: true },
  error: { type: String, default: '' },
  loading: { type: Boolean, default: false }
})

defineEmits(['submit'])

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: var(--bg-dark);
}
.auth-bg { position: absolute; inset: 0; pointer-events: none; }
.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.12;
}
.orb-1 { width: 400px; height: 400px; background: #c9a96e; top: -10%; left: -10%; }
.orb-2 { width: 350px; height: 350px; background: #8ba888; bottom: -15%; right: -5%; }
.orb-3 { width: 300px; height: 300px; background: #c9a96e; top: 50%; left: 60%; opacity: 0.08; }
.auth-card {
  position: relative;
  width: 400px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 40px 36px;
  backdrop-filter: blur(10px);
}
.auth-header { text-align: center; margin-bottom: 32px; }
.auth-icon { margin-bottom: 16px; }
.auth-header h2 { font-size: 24px; color: var(--text-primary); margin-bottom: 8px; }
.auth-sub { font-size: 14px; color: var(--text-muted); }
.form-group { margin-bottom: 20px; }
.form-group label {
  display: block;
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
  font-weight: 500;
}
.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.input-icon {
  position: absolute;
  left: 14px;
  font-size: 16px;
  pointer-events: none;
}
.input-wrapper input {
  width: 100%;
  padding: 12px 14px 12px 42px;
  background: var(--bg-dark);
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--text-primary);
  font-size: 15px;
  transition: border-color 0.2s;
}
.input-wrapper input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(201,169,110,0.1);
}
.error {
  color: #f56565;
  font-size: 13px;
  margin-bottom: 12px;
  text-align: center;
}
.btn-block { width: 100%; padding: 12px; font-size: 15px; }
.btn-loading { display: flex; align-items: center; justify-content: center; gap: 8px; }
.spinner {
  width: 16px; height: 16px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.auth-redirect {
  text-align: center;
  margin-top: 24px;
  font-size: 14px;
  color: var(--text-muted);
}
.auth-redirect a {
  color: var(--primary-light);
  font-weight: 500;
}
.auth-redirect a:hover { text-decoration: underline; }
</style>
