<template>
  <AdminLayout>
    <div class="page-header">
      <h1 class="page-title">知识库管理</h1>
      <div class="header-actions">
        <button class="refresh-btn" @click="loadDocs">刷新</button>
        <label class="upload-btn btn-primary">
          上传文档
          <input type="file" hidden accept=".docx,.pdf,.txt,.md" @change="handleUpload" />
        </label>
      </div>
    </div>

    <div class="docs-table card">
      <table>
        <thead>
          <tr>
            <th>文档名称</th>
            <th>类型</th>
            <th>状态</th>
            <th>上传时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="doc in docs" :key="doc.id">
            <td class="doc-title">{{ doc.title }}</td>
            <td><span class="file-type">{{ doc.file_type }}</span></td>
            <td>
              <span class="status" :class="doc.status">
                {{ statusLabel(doc.status) }}
              </span>
            </td>
            <td class="time-cell">{{ formatTime(doc.created_at) }}</td>
            <td class="actions">
              <button
                class="action-btn reindex"
                :disabled="doc.status === 'processing'"
                @click="handleReindex(doc.id)"
              >重新索引</button>
              <button class="action-btn delete" @click="handleDelete(doc.id)">删除</button>
            </td>
          </tr>
          <tr v-if="docs.length === 0">
            <td colspan="5" class="empty">
              <p>暂无知识库文档</p>
              <p class="hint">上传景区相关的 .docx / .txt / .md 文档，系统会自动解析并纳入AI知识库</p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AdminLayout from '../components/layout/AdminLayout.vue'
import { api } from '../services/api.js'

const docs = ref([])

onMounted(() => { loadDocs() })

async function loadDocs() {
  try { const data = await api.getDocs(); docs.value = data.docs } catch {}
}

function statusLabel(s) {
  const map = { pending: '待处理', processing: '索引中', completed: '已索引', error: '索引失败' }
  return map[s] || s
}

function formatTime(t) {
  if (!t) return ''
  return t.replace('T', ' ').substring(0, 19)
}

async function handleUpload(e) {
  const file = e.target.files[0]
  if (!file) return
  const formData = new FormData()
  formData.append('file', file)
  formData.append('title', file.name)
  try {
    await api.uploadDoc(formData)
    alert('上传成功，正在索引...')
    await loadDocs()
  } catch (err) {
    alert('上传失败: ' + err.message)
  }
}

async function handleReindex(id) {
  try {
    await api.reindexDoc(id)
    alert('重新索引完成')
    await loadDocs()
  } catch (err) {
    alert('重新索引失败: ' + err.message)
  }
}

async function handleDelete(id) {
  if (!confirm('确定删除此文档及其索引数据？')) return
  await api.deleteDoc(id)
  await loadDocs()
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}
.page-title { font-size: 24px; color: var(--primary-light); }
.header-actions { display: flex; gap: 12px; align-items: center; }
.refresh-btn {
  padding: 8px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-muted);
  font-size: 14px;
}
.refresh-btn:hover { border-color: var(--primary); color: var(--primary-light); }
.upload-btn { cursor: pointer; padding: 10px 24px; }

.docs-table { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid var(--border); font-size: 14px; }
th { color: var(--text-muted); font-weight: 500; }
.doc-title { font-weight: 500; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.file-type {
  padding: 2px 8px;
  background: var(--bg-dark);
  border-radius: 4px;
  font-size: 12px;
  color: var(--text-muted);
}
.time-cell { color: var(--text-muted); font-size: 13px; }

.status {
  padding: 2px 10px;
  border-radius: 10px;
  font-size: 12px;
}
.status.pending { background: rgba(250, 173, 20, 0.15); color: #faad14; }
.status.processing { background: rgba(24, 144, 255, 0.15); color: #1890ff; }
.status.completed { background: rgba(82, 196, 26, 0.15); color: #52c41a; }
.status.error { background: rgba(245, 34, 45, 0.12); color: #f5222d; }

.actions { display: flex; gap: 8px; }
.action-btn {
  padding: 4px 12px;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 12px;
}
.action-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.action-btn.reindex { color: #1890ff; border-color: rgba(24, 144, 255, 0.3); }
.action-btn.reindex:hover:not(:disabled) { background: rgba(24, 144, 255, 0.08); }
.action-btn.delete { color: var(--accent); border-color: rgba(212, 68, 62, 0.3); }
.action-btn.delete:hover { background: rgba(212, 68, 62, 0.08); }

.empty { text-align: center; padding: 60px 20px; }
.empty p { color: var(--text-muted); margin-bottom: 8px; }
.empty .hint { font-size: 13px; color: var(--text-muted); opacity: 0.6; }
</style>
