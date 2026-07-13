const fs = require('fs');
const path = 'E:/大三软件杯/景区导览服务AI数字人/packages/admin-frontend/src/views/Dashboard.vue';

const content = '<template>\n  <AdminLayout>\n    <h1 class="page-title">' + '数据看板' + '</h1>\n\n    <div class="stats-grid">\n      <div class="stat-card" v-for="s in stats" :key="s.label">\n        <div class="stat-icon" :style="{ background: s.bg }">{{ s.icon }}</div>\n        <div class="stat-info">\n          <div class="stat-value">{{ s.value }}</div>\n          <div class="stat-label">{{ s.label }}</div>\n        </div>\n      </div>\n    </div>\n  </AdminLayout>\n</template>';

fs.writeFileSync(path, content, 'utf-8');
console.log('test ok');
