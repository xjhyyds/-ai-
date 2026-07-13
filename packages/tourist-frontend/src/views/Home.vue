<template>
  <div class="home">
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-bg"></div>
      <div class="container hero-content">
        <div class="hero-left">
          <h1 class="hero-title">
            <span class="gold">灵山胜境</span>
            <br>AI数字人智能导览
          </h1>
          <p class="hero-desc">7x24小时在线，为您提供专业、生动的景点讲解、文化解读与个性化路线推荐。让每一次游览都成为难忘的文化之旅。</p>
          <div class="hero-actions">
            <router-link to="/chat" class="btn-primary btn-lg" v-if="auth.isLoggedIn">开始导览</router-link>
            <router-link to="/register" class="btn-primary btn-lg" v-else>立即体验</router-link>
            <router-link to="/routes" class="btn-outline btn-lg">游览路线</router-link>
          </div>
        </div>
        <div class="hero-right">
          <div class="avatar-preview">
            <div class="avatar-circle">
              <span class="avatar-face">🧑‍💼</span>
            </div>
            <div class="avatar-label">AI导游 · 小灵</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section class="features container">
      <h2 class="section-title">智慧导览体验</h2>
      <div class="feature-grid">
        <div class="feature-card" v-for="f in features" :key="f.title">
          <div class="feature-icon">{{ f.icon }}</div>
          <h3>{{ f.title }}</h3>
          <p>{{ f.desc }}</p>
        </div>
      </div>
    </section>

    <!-- Personalized Recommendations (logged in only) -->
    <section class="recommend container" v-if="auth.isLoggedIn && recommendations.routes.length">
      <h2 class="section-title">为您推荐</h2>
      <p class="rec-greeting">{{ recommendations.greeting }}</p>
      <div class="rec-grid">
        <div class="rec-routes" v-if="recommendations.routes.length">
          <h3 class="rec-subtitle">推荐路线</h3>
          <div class="rec-route-list">
            <router-link v-for="r in recommendations.routes" :key="r.id" :to="'/routes'" class="rec-route-card card">
              <span class="route-type-badge">{{ typeLabel(r.type) }}</span>
              <span class="route-name">{{ r.name }}</span>
              <span class="route-duration">{{ r.duration_hours }}小时</span>
            </router-link>
          </div>
        </div>
        <div class="rec-spots" v-if="recommendations.spots.length">
          <h3 class="rec-subtitle">你可能感兴趣的景点</h3>
          <div class="rec-spot-grid">
            <router-link v-for="s in recommendations.spots.slice(0, 6)" :key="s.spot_id" :to="'/spots/' + s.spot_id" class="rec-spot-card card">
              <span class="spot-name">{{ s.name }}</span>
              <span class="spot-hl">{{ s.highlights?.substring(0, 40) || '' }}</span>
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- Quick Start Questions -->
    <section class="quick-start container">
      <h2 class="section-title">常见问题</h2>
      <div class="question-grid">
        <div class="question-card" v-for="q in quickQuestions" :key="q.id" @click="goChat(q.question)">
          {{ q.question }}
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { api } from '../services/api.js'

const auth = useAuthStore()
const router = useRouter()
const quickQuestions = ref([])
const recommendations = reactive({ routes: [], spots: [], greeting: '' })

const features = [
  { icon: '🎤', title: '语音交互', desc: '支持语音输入与语音合成，数字人同步口型与表情，带来面对面交流般的自然体验。' },
  { icon: '📚', title: '知识渊博', desc: '基于景区权威资料构建知识库，精准回答历史文化、建筑艺术、佛教典故等各类问题。' },
  { icon: '🗺️', title: '个性推荐', desc: '根据您的兴趣爱好推荐专属游览路线，历史迷、自然控、亲子游各有精彩。' },
  { icon: '💬', title: '情感互动', desc: '数字人具备情感感知能力，热情、耐心、专业，让每次对话都如沐春风。' }
]

function typeLabel(t) {
  const map = { history: '历史文化', nature: '自然风光', complete: '全景游览', family: '亲子欢乐' }
  return map[t] || t
}

onMounted(async () => {
  try {
    const data = await api.quickQuestions()
    quickQuestions.value = data.questions.slice(0, 6)
  } catch {}
  if (auth.isLoggedIn) {
    try {
      const rec = await api.getRecommendations()
      recommendations.routes = rec.routes || []
      recommendations.spots = rec.spots || []
      recommendations.greeting = rec.greeting || ''
    } catch {}
  }
})

function goChat(question) {
  if (!auth.isLoggedIn) {
    router.push('/login')
    return
  }
  router.push({ path: '/chat', query: { q: question } })
}
</script>

<style scoped>
.hero {
  position: relative;
  padding: 100px 0 80px;
  overflow: hidden;
}
.hero-bg {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 30% 50%, rgba(201, 169, 110, 0.08) 0%, transparent 70%),
              radial-gradient(ellipse at 70% 30%, rgba(212, 68, 62, 0.05) 0%, transparent 70%);
}
.hero-content {
  display: flex;
  align-items: center;
  gap: 60px;
  position: relative;
  z-index: 1;
}
.hero-title {
  font-size: 48px;
  font-weight: 900;
  line-height: 1.2;
  margin-bottom: 20px;
}
.gold { color: var(--primary-light); }
.hero-desc {
  font-size: 18px;
  color: var(--text-muted);
  max-width: 500px;
  margin-bottom: 32px;
  line-height: 1.8;
}
.hero-actions { display: flex; gap: 16px; }
.btn-lg { padding: 14px 32px; font-size: 16px; }

.avatar-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}
.avatar-circle {
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(201, 169, 110, 0.15), rgba(201, 169, 110, 0.05));
  border: 2px solid var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: float 3s ease-in-out infinite;
}
.avatar-face { font-size: 80px; }
.avatar-label {
  color: var(--primary-light);
  font-weight: 600;
  font-size: 18px;
}
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.section-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--primary-light);
  text-align: center;
  margin-bottom: 16px;
}
.features { padding: 60px 20px; }
.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
}
.feature-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 32px;
  text-align: center;
  transition: all 0.3s;
}
.feature-card:hover {
  border-color: var(--primary);
  transform: translateY(-4px);
}
.feature-icon { font-size: 48px; margin-bottom: 16px; }
.feature-card h3 { font-size: 18px; margin-bottom: 8px; color: var(--primary-light); }
.feature-card p { font-size: 14px; color: var(--text-muted); line-height: 1.7; }

/* Recommendations */
.recommend { padding: 40px 20px; }
.rec-greeting { text-align: center; color: var(--text-muted); margin-bottom: 32px; font-size: 16px; max-width: 600px; margin-left: auto; margin-right: auto; }
.rec-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
.rec-subtitle { font-size: 18px; margin-bottom: 16px; color: var(--text); }
.rec-route-list { display: flex; flex-direction: column; gap: 10px; }
.rec-route-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  text-decoration: none;
  color: var(--text);
  transition: all 0.2s;
}
.rec-route-card:hover { border-color: var(--primary); }
.route-type-badge {
  padding: 2px 10px;
  background: rgba(201, 169, 110, 0.15);
  color: var(--primary-light);
  border-radius: 10px;
  font-size: 12px;
  white-space: nowrap;
}
.route-name { flex: 1; font-weight: 600; font-size: 15px; }
.route-duration { color: var(--text-muted); font-size: 13px; }
.rec-spot-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.rec-spot-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px;
  text-decoration: none;
  color: var(--text);
  transition: all 0.2s;
}
.rec-spot-card:hover { border-color: var(--primary); }
.rec-spot-card .spot-name { font-weight: 600; font-size: 15px; }
.rec-spot-card .spot-hl { font-size: 12px; color: var(--text-muted); line-height: 1.5; }

.quick-start { padding: 60px 20px 80px; }
.question-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.question-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 15px;
}
.question-card:hover {
  border-color: var(--primary);
  background: var(--bg-card-hover);
}

@media (max-width: 768px) {
  .hero-content { flex-direction: column; text-align: center; }
  .hero-title { font-size: 32px; }
  .hero-desc { max-width: 100%; }
  .hero-actions { justify-content: center; }
  .avatar-circle { width: 140px; height: 140px; }
  .avatar-face { font-size: 56px; }
  .rec-grid { grid-template-columns: 1fr; }
}
</style>
