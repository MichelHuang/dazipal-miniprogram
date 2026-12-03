import { cache } from './method.js'

const token_key = 'app_user_token'

export const getToken = () => {
  return uni.getStorageSync(token_key)
}

export const setToken = data => {
  return uni.setStorageSync(token_key, data)
}

export const removeToken = () => {
    return uni.removeStorageSync(token_key)
}

export const hasToken = () => {
    return !!getToken()
}