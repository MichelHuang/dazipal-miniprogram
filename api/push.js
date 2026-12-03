import request from '../utils/request.js'

// 添加Push
export function addPush(data) {
  return request('/push/add', 'POST', data)
}

// 管理员添加push
export function addAdminPush(data) {
   return request('/admin/push/add', 'POST', data)
}

// 添加push并上传图片
export function addPushImage(data) {
  return request('/push/add/image', 'POST', data)
}

// 管理员添加push并上传图片
export function addAdminPushImage(data) {
  return request('/admin/push/add/image', 'POST', data)
}

// 删除push
export function delPush(data) {
  return request('/push/delete', 'POST', data)
}

// 管理员删除push
export function delAdminpush(data) {
  return request('/admin/push/delete', 'POST', data)
}

// 更新push
export function updatePush(data) {
   return request('/push/update', 'POST', data)
}

// 管理员更新push
export function updateAdminPush(data) {
  return request('/admin/push/update', 'POST', data)
}

// 更新push图片
export function updatePushImage(data) {
   return request('/push/update/image', 'POST', data)
}

// 管理员更新push图片
export function updateAdminPushImage(data) {
   return request('/admin/push/update/image', 'POST', data)
}

// 获取push详情
export function getPushDetail(data) {
   return request('/push/get', 'POST', data)
}

// 查询push列表
export function getPushList(data) {
  return request('/push/list', 'POST', data)
}

// 查询push数量
export function getPushCount(data) {
  return request('/push/count', 'POST', data)
}

// 添加书签（收藏）
export function addBookMark(data) {
   return request('/push/bookmark', 'POST', data)
}

// 取消书签（收藏）
export function cancelBookMark(data) {
   return request('/push/bookmark/remove', 'POST', data)
}