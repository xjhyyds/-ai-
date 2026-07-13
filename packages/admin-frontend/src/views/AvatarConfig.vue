<template>
  <AdminLayout>
    <h1 class="page-title">数字人形象配置</h1>

    <div class="config-grid">
      <div class="config-card card" v-for="section in sections" :key="section.key">
        <h3>{{ section.title }}</h3>
        <div class="config-form">
          <div v-for="field in section.fields" :key="field.key" class="form-group">
            <label>{{ field.label }}</label>
            <input v-if="field.type === 'text'" v-model="config[section.key][field.key]" />
            <select v-if="field.type === 'select'" v-model="config[section.key][field.key]">
              <option v-for="o in field.options" :key="o" :value="o">{{ o }}</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <button class="btn-primary" @click="saveConfig" :disabled="saving" style="margin-top:24px">
      {{ saving ? '保存中...' : '保存配置' }}
    </button>
    <p v-if="saved" class="saved-msg">配置已保存</p>
  </AdminLayout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import AdminLayout from '../components/layout/AdminLayout.vue'
import { api } from '../services/api.js'

const config = reactive({
  appearance: {},
  voice: {},
  personality: {}
})

const sections = [
  {
    key: 'appearance', title: '外观设置',
    fields: [
      { key: 'skinTone', label: '肤色', type: 'text' },
      { key: 'outfit', label: '服装风格', type: 'select', options: ['traditional', 'modern', 'casual'] },
      { key: 'outfitColor', label: '服装颜色', type: 'text' },
      { key: 'hairStyle', label: '发型', type: 'select', options: ['classic', 'modern', 'elegant'] }
    ]
  },
  {
    key: 'voice', title: '语音设置',
    fields: [
      { key: 'rate', label: '语速', type: 'text' },
      { key: 'pitch', label: '音调', type: 'text' },
      { key: 'voiceName', label: '语音', type: 'text' }
    ]
  },
  {
    key: 'personality', title: '人设',
    fields: [
      { key: 'name', label: '名称', type: 'text' },
      { key: 'speakingStyle', label: '说话风格', type: 'text' }
    ]
  }
]

const saving = ref(false)
const saved = ref(false)

onMounted(async () => {
  try {
    const data = await api.getAvatarConfig()
    Object.assign(config.appearance, data.config.appearance || {})
    Object.assign(config.voice, data.config.voice || {})
    Object.assign(config.personality, data.config.personality || {})
  } catch {}
})

async function saveConfig() {
  saving.value = true
  try {
    for (const key of ['appearance', 'voice', 'personality']) {
      await api.updateAvatarConfig(key, config[key])
    }
    saved.value = true
    setTimeout(() => { saved.value = false }, 2000)
  } catch (e) {
    alert('保存失败: ' + e.message)
  }
  saving.value = false
}
</script>

<style scoped>
.page-title { font-size: 24px; color: var(--primary-light); margin-bottom: 24px; }
.config-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
.config-card h3 { font-size: 16px; color: var(--primary-light); margin-bottom: 16px; }
.form-group { margin-bottom: 12px; }
.form-group label { display: block; font-size: 13px; color: var(--text-muted); margin-bottom: 4px; }
.form-group input, .form-group select { width: 100%; }
.saved-msg { color: var(--success); font-size: 14px; margin-top: 8px; }
</style>
