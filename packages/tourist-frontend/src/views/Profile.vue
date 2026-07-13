<template>
  <div class="profile-page container">
    <h1 class="page-title">个人中心</h1>
    <div class="profile-card card">
      <div class="profile-header">
        <div class="profile-avatar">👤</div>
        <div>
          <h2>{{ auth.user?.username || '用户' }}</h2>
          <p class="role-badge">游客</p>
        </div>
      </div>
      <div class="profile-section">
        <h3>游览偏好</h3>
        <div class="preference-tags">
          <span
            v-for="p in preferences"
            :key="p.key"
            class="pref-tag"
            :class="{ selected: p.selected }"
            @click="p.selected = !p.selected"
          >{{ p.label }}</span>
        </div>
        <button class="btn-primary" @click="savePrefs" style="margin-top:16px">保存偏好</button>
        <p v-if="saved" class="saved-msg">已保存！</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { api } from '../services/api.js'

const auth = useAuthStore()
const saved = ref(false)

const preferences = ref([
  { key: 'history', label: '历史文化', selected: false },
  { key: 'culture', label: '佛教文化', selected: false },
  { key: 'architecture', label: '建筑艺术', selected: false },
  { key: 'nature', label: '自然风光', selected: false },
  { key: 'photo', label: '摄影打卡', selected: false },
  { key: 'family', label: '亲子出游', selected: false },
  { key: 'meditation', label: '禅修冥想', selected: false }
])

onMounted(async () => {
  try {
    const data = await api.getRecommendations()
    const interests = data.interests || []
    for (const p of preferences.value) {
      if (interests.includes(p.key)) p.selected = true
    }
  } catch {}
})

async function savePrefs() {
  const interests = preferences.value.filter(p => p.selected).map(p => p.key)
  await api.updatePreferences({ interests })
  saved.value = true
  setTimeout(() => { saved.value = false }, 2000)
}
</script>

<style scoped>
.profile-page { padding: 40px 20px; max-width: 600px; margin: 0 auto; }
.profile-card { padding: 32px; }
.profile-header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
}
.profile-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--bg-dark);
  border: 2px solid var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
}
.role-badge {
  display: inline-block;
  padding: 2px 12px;
  background: rgba(201, 169, 110, 0.15);
  color: var(--primary-light);
  border-radius: 12px;
  font-size: 13px;
  margin-top: 4px;
}
.profile-section h3 {
  font-size: 16px;
  color: var(--text-muted);
  margin-bottom: 12px;
}
.preference-tags { display: flex; flex-wrap: wrap; gap: 10px; }
.pref-tag {
  padding: 6px 16px;
  border: 1px solid var(--border);
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--text-muted);
}
.pref-tag:hover { border-color: var(--primary); color: var(--primary-light); }
.pref-tag.selected {
  background: rgba(201, 169, 110, 0.15);
  border-color: var(--primary);
  color: var(--primary-light);
}
.saved-msg { color: var(--success); font-size: 14px; margin-top: 8px; }
</style>
