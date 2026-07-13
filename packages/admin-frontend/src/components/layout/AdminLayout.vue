<template>
  <div class="admin-layout">
    <Sidebar />
    <div class="admin-right">
      <Header />
      <main class="admin-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup>
import Sidebar from './Sidebar.vue'
import Header from './Header.vue'
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
}
.admin-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-left: 240px;
}
.admin-content {
  flex: 1;
  padding: 24px;
  background: var(--bg-dark);
}
</style>
