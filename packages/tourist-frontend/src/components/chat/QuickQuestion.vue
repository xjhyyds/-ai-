<template>
  <div class="quick-questions" v-if="questions.length > 0">
    <div class="quick-scroll">
      <span
        v-for="q in questions"
        :key="q.id"
        class="quick-chip"
        @click="$emit('select', q.question)"
      >{{ q.question }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../../services/api.js'

defineEmits(['select'])

const questions = ref([])

onMounted(async () => {
  try {
    const data = await api.quickQuestions()
    questions.value = data.questions.slice(0, 5)
  } catch {}
})
</script>

<style scoped>
.quick-questions { margin-bottom: 10px; }
.quick-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  flex-wrap: wrap;
}
.quick-chip {
  padding: 4px 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  font-size: 13px;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}
.quick-chip:hover {
  border-color: var(--primary);
  color: var(--primary-light);
  background: rgba(201, 169, 110, 0.08);
}
</style>
