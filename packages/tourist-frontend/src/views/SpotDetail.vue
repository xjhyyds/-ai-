<template>
  <div class="spot-page container">
    <div v-if="spot" class="spot-detail">
      <button class="back-btn" @click="$router.back()">← 返回</button>
      <div class="spot-header">
        <span class="spot-id-badge">{{ spot.spot_id }}</span>
        <h1 class="spot-name">{{ spot.name }}</h1>
        <span class="spot-area">{{ spot.scenic_area }}</span>
      </div>

      <div class="spot-sections">
        <section class="spot-section card" v-if="spot.location">
          <h3>位置</h3>
          <p>{{ spot.location }}</p>
        </section>

        <section class="spot-section card" v-if="spot.scale_features">
          <h3>规模与外观</h3>
          <p>{{ spot.scale_features }}</p>
        </section>

        <section class="spot-section card" v-if="spot.cultural_connotation">
          <h3>文化内涵</h3>
          <p>{{ spot.cultural_connotation }}</p>
        </section>

        <section class="spot-section card highlight" v-if="spot.detailed_description">
          <h3>详细介绍</h3>
          <p>{{ spot.detailed_description }}</p>
        </section>

        <section class="spot-section card" v-if="spot.highlights">
          <h3>游玩亮点</h3>
          <p>{{ spot.highlights }}</p>
        </section>

        <section class="spot-section card" v-if="spot.visit_info">
          <h3>参观信息</h3>
          <p>{{ spot.visit_info }}</p>
        </section>

        <section class="spot-section card" v-if="spot.notes">
          <h3>备注</h3>
          <p>{{ spot.notes }}</p>
        </section>
      </div>
    </div>
    <div v-else-if="loading" class="loading">加载中...</div>
    <div v-else class="not-found">景点未找到</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../services/api.js'

const route = useRoute()
const spot = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const data = await api.getSpot(route.params.id)
    spot.value = data.spot
  } catch {}
  loading.value = false
})
</script>

<style scoped>
.spot-page { padding: 40px 20px; max-width: 800px; margin: 0 auto; }
.back-btn {
  background: none;
  color: var(--primary-light);
  font-size: 15px;
  margin-bottom: 24px;
  padding: 0;
}
.spot-header { margin-bottom: 32px; }
.spot-id-badge {
  padding: 2px 10px;
  background: rgba(201, 169, 110, 0.15);
  color: var(--primary-light);
  border-radius: 12px;
  font-size: 13px;
}
.spot-name { font-size: 32px; margin: 8px 0; color: var(--text); }
.spot-area { color: var(--text-muted); font-size: 14px; }
.spot-sections { display: flex; flex-direction: column; gap: 16px; }
.spot-section h3 {
  font-size: 16px;
  color: var(--primary-light);
  margin-bottom: 8px;
}
.spot-section p {
  font-size: 15px;
  color: var(--text);
  line-height: 1.8;
}
.spot-section.highlight {
  border-color: var(--primary);
  background: rgba(201, 169, 110, 0.04);
}
</style>
