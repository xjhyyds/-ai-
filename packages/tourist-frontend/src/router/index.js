import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { title: '灵山导览' }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录', guest: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/Register.vue'),
    meta: { title: '注册', guest: true }
  },
  {
    path: '/chat',
    name: 'Chat',
    component: () => import('../views/Chat.vue'),
    meta: { title: 'AI 导览', requiresAuth: true }
  },
  {
    path: '/chat/:sessionId',
    name: 'ChatSession',
    component: () => import('../views/Chat.vue'),
    meta: { title: 'AI 导览', requiresAuth: true }
  },
  {
    path: '/spots/:id',
    name: 'SpotDetail',
    component: () => import('../views/SpotDetail.vue'),
    meta: { title: '景点详情' }
  },
  {
    path: '/routes',
    name: 'TourRoutes',
    component: () => import('../views/TourRoutes.vue'),
    meta: { title: '游览路线' }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('../views/Profile.vue'),
    meta: { title: '个人中心', requiresAuth: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

// Navigation guard
router.beforeEach((to, _from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 灵山景区导览` : '灵山景区导览'

  const token = localStorage.getItem('token')
  if (to.meta.requiresAuth && !token) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (to.meta.guest && token) {
    return next('/chat')
  }
  next()
})

export default router
