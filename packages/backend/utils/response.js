// 统一 API 响应格式
export function success(res, data = null, message = 'ok', status = 200) {
  return res.status(status).json({ code: 0, message, data })
}

export function fail(res, message = '内部错误', status = 500, code = -1) {
  return res.status(status).json({ code, message, data: null })
}

export function paginated(res, { list, total, page, pageSize }) {
  return res.json({
    code: 0, message: 'ok',
    data: { list, total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
  })
}
