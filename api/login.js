import request from '../utils/request.js'

// 自动登录
export function login(data) {
  return request('/auth/password', 'POST', data)
}

// 小程序授权登录
export function authLogin(data) {
  return request('/auth/mini', 'POST', data)
}

// 小程序注册当前用户
export function userRegister(data) {
  return request('/user/register/mini', 'POST', data)
}

// 注销账号
export function delAccount(data) {
  return request('/user/unregister/mini', 'POST', data)
}

// 解绑
export function rebindUser(data) {
   return request('/user/rebind/mini', 'POST', data)
}