<template>
  <AuthForm :is-login="true" :error="error" :loading="loading" @submit="handleLogin" />
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import AuthForm from '../components/common/AuthForm.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const error = ref('')
const loading = ref(false)

async function handleLogin({ username, password }) {
  error.value = ''
  loading.value = true
  try {
    await authStore.login(username, password)
    const redirect = route.query.redirect || '/chat'
    router.push(redirect)
  } catch (err) {
    error.value = err.response?.data?.message || err.message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>
