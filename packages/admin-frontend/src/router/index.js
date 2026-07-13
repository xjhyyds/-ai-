import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '管理员登录' }
  },
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue'),
    meta: { title: '管理仪表盘', requiresAuth: true }
  },
  {
    path: '/knowledge',
    name: 'KnowledgeBase',
    component: () => import('../views/KnowledgeBase.vue'),
    meta: { title: '知识库管理', requiresAuth: true }
  },
  {
    path: '/avatar',
    name: 'AvatarConfig',
    component: () => import('../views/AvatarConfig.vue'),
    meta: { title: '数字人配置', requiresAuth: true }
  },
  {
    path: '/docs/edit',
    name: 'DocEdit',
    component: () => import('../views/DocEdit.vue'),
    meta: { title: '文档编辑', requiresAuth: true }
  },
  {
    path: '/sentiment',
    name: 'SentimentReports',
    component: () => import('../views/SentimentReports.vue'),
    meta: { title: '情感分析', requiresAuth: true }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../views/Settings.vue'),
    meta: { title: '系统设置', requiresAuth: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory('/admin'),
  routes,
  scrollBehavior() { return { top: 0 } }
})

router.beforeEach((to, _from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 灵山管理后台` : '灵山管理后台'
  const token = localStorage.getItem('adminToken')
  if (to.meta.requiresAuth && !token) return next('/login')
  if (to.path === '/login' && token) return next('/')
  next()
})

export default router
