<template>
  <AuthForm :is-login="false" :error="error" :loading="loading" @submit="handleRegister" />
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import AuthForm from '../components/common/AuthForm.vue'

const router = useRouter()
const auth = useAuthStore()
const error = ref('')
const loading = ref(false)

async function handleRegister({ username, password, confirmPassword }) {
  error.value = ''
  if (password !== confirmPassword) {
    error.value = '两次密码不一致'
    return
  }
  if (password.length < 6) {
    error.value = '密码至少6位'
    return
  }
  loading.value = true
  try {
    await auth.register(username, password)
    router.push('/chat')
  } catch (e) {
    error.value = e.message || '注册失败'
  } finally {
    loading.value = false
  }
}
</script>
