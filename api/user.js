import request from '../utils/request.js'

// 获取当前用户
export function getUser() {
  return request('/user/authorized/get', 'POST')
}

// 更新当前用户信息
export function updateUser(data) {
  return request('/user/update', 'POST', data)
}

// 更新当前用户密码
export function updatePassword(data) {
  return request('/user/update/password', 'POST', data)
}

// 更新头像
export function updateAvatar(data) {
  return request('/user/update/avatar', 'POST', data)
}

// 查询符合条件的列表
export function getAdminUserList(data) {
  return request('/admin/user/list', 'POST', data)
}