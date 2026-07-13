<template>
  <div class="routes-page">
    <!-- Hero header -->
    <section class="routes-hero">
      <h1 class="page-title">游览路线推荐</h1>
      <p class="page-desc">根据您的兴趣，选择最适合的灵山胜境游览路线</p>
      <div class="type-filters">
        <button
          v-for="t in types"
          :key="t.value"
          class="filter-btn"
          :class="{ active: activeType === t.value }"
          @click="activeType = t.value"
        >
          <span class="filter-icon">{{ t.icon }}</span>
          {{ t.label }}
        </button>
      </div>
    </section>

    <!-- Route cards -->
    <section class="route-grid container">
      <div class="route-card" v-for="r in filteredRoutes" :key="r.id">
        <div class="route-card-header">
          <div class="route-meta">
            <span class="route-type-badge">{{ typeLabel(r.type) }}</span>
            <span class="route-duration">
              <span class="dur-icon">⏱</span>
              {{ r.duration_hours }}小时
            </span>
          </div>
          <h3 class="route-name">{{ r.name }}</h3>
        </div>
        <p class="route-desc">{{ r.description }}</p>
        <div class="route-spots">
          <span class="section-label">途经景点</span>
          <div class="spot-tags">
            <span
              class="spot-tag"
              v-for="(sid, idx) in r.spot_ids"
              :key="sid"
              @click="$router.push('/spots/' + sid)"
            >
              <span class="spot-num">{{ idx + 1 }}</span>
              {{ getSpotName(sid) }}
            </span>
          </div>
        </div>
      </div>

      <div v-if="filteredRoutes.length === 0" class="empty">
        <span class="empty-icon">🗺️</span>
        <p>暂无该类型的路线</p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../services/api.js'

const routes = ref([])
const spots = ref([])
const activeType = ref('')

const types = [
  { label: '全部', value: '', icon: '📋' },
  { label: '历史文化', value: 'history', icon: '📜' },
  { label: '自然风光', value: 'nature', icon: '🌿' },
  { label: '全景游览', value: 'complete', icon: '🏯' },
  { label: '亲子欢乐', value: 'family', icon: '👨‍👩‍👧' }
]

const filteredRoutes = computed(() => {
  if (!activeType.value) return routes.value
  return routes.value.filter(r => r.type === activeType.value)
})

function typeLabel(type) {
  const map = { history: '历史文化', nature: '自然风光', complete: '全景游览', family: '亲子欢乐' }
  return map[type] || type
}

function getSpotName(sid) {
  const s = spots.value.find(sp => sp.spot_id === sid)
  return s ? s.name : sid
}

onMounted(async () => {
  try {
    const [rData, sData] = await Promise.all([api.getRoutes(), api.getSpots()])
    routes.value = rData.routes
    spots.value = sData.spots
  } catch (e) {
    console.error('Failed to load routes:', e)
  }
})
</script>

<style scoped>
.routes-page { min-height: calc(100vh - 64px); }

.routes-hero {
  text-align: center;
  padding: 60px 20px 40px;
  background: radial-gradient(ellipse at 50% 0%, rgba(201,169,110,0.06) 0%, transparent 70%);
}
.routes-hero .page-title {
  font-size: 32px;
  background: linear-gradient(135deg, var(--primary-light), var(--primary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.page-desc { color: var(--text-muted); margin: 12px 0 28px; font-size: 16px; }
.type-filters { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.filter-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 22px;
  background: var(--bg-card);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 24px;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  transition: all 0.25s;
}
.filter-btn:hover {
  border-color: var(--primary);
  color: var(--primary-light);
  transform: translateY(-2px);
}
.filter-btn.active {
  background: linear-gradient(135deg, rgba(201,169,110,0.15), rgba(201,169,110,0.05));
  border-color: var(--primary);
  color: var(--primary-light);
  box-shadow: 0 4px 20px rgba(201,169,110,0.1);
}
.filter-icon { font-size: 16px; }

.route-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 24px;
  padding: 20px 20px 60px;
}
.route-card {
  background: linear-gradient(145deg, var(--bg-card), rgba(19,24,64,0.6));
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 16px;
  padding: 28px;
  transition: all 0.3s;
}
.route-card:hover {
  border-color: rgba(201,169,110,0.25);
  transform: translateY(-4px);
  box-shadow: 0 12px 40px rgba(0,0,0,0.3);
}
.route-card-header { margin-bottom: 16px; }
.route-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.route-type-badge {
  padding: 4px 14px;
  background: rgba(201,169,110,0.12);
  color: var(--primary-light);
  border: 1px solid rgba(201,169,110,0.2);
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
}
.route-duration {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-muted);
}
.dur-icon { font-size: 14px; }
.route-name {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
}
.route-desc {
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.8;
  margin-bottom: 20px;
}
.route-spots { border-top: 1px solid rgba(255,255,255,0.05); padding-top: 16px; }
.section-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 10px;
  display: block;
}
.spot-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.spot-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: var(--bg-dark);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 20px;
  font-size: 13px;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}
.spot-tag:hover {
  border-color: var(--primary);
  color: var(--primary-light);
  background: rgba(201,169,110,0.06);
}
.spot-num {
  width: 18px; height: 18px;
  border-radius: 50%;
  background: rgba(201,169,110,0.15);
  color: var(--primary-light);
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 80px 20px;
}
.empty-icon { font-size: 48px; display: block; margin-bottom: 12px; }
.empty p { color: var(--text-muted); font-size: 16px; }

@media (max-width: 768px) {
  .route-grid { grid-template-columns: 1fr; padding: 16px; }
  .routes-hero .page-title { font-size: 24px; }
}
</style>
