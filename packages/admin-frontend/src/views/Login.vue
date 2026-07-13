<template>
  <div class="login-page">
    <div class="login-card card">
      <h2>管理员登录</h2>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label>用户名</label>
          <input v-model="username" type="text" placeholder="管理员账号" required />
        </div>
        <div class="form-group">
          <label>密码</label>
          <input v-model="password" type="password" placeholder="管理员密码" required />
        </div>
        <p v-if="error" class="error">{{ error }}</p>
        <button type="submit" class="btn-primary btn-block" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../services/api.js'

const router = useRouter()
const username = ref('admin')
const password = ref('admin123')
const error = ref('')
const loading = ref(false)

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    const data = await api.login(username.value, password.value)
    if (data.user.role !== 'admin') {
      error.value = '需要管理员权限'
      return
    }
    localStorage.setItem('adminToken', data.token)
    router.push('/')
  } catch (e) {
    error.value = e.message
  }
  loading.value = false
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-dark);
}
.login-card {
  width: 100%;
  max-width: 400px;
  padding: 40px;
}
.login-card h2 { font-size: 24px; margin-bottom: 24px; color: var(--primary-light); text-align: center; }
.form-group { margin-bottom: 16px; }
.form-group label { display: block; margin-bottom: 6px; font-size: 14px; color: var(--text-muted); }
.form-group input { width: 100%; }
.error { color: var(--accent); font-size: 14px; margin-bottom: 16px; }
.btn-block { width: 100%; padding: 12px; font-size: 16px; }
</style>
