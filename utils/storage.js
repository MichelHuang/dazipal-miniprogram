// src/utils/storage.js

/**
 * UniApp 存储封装模块
 * 目标：提供方便快捷、自动处理 JSON 序列化的存储方法
 */

// --- 键名管理 (Key Management) ---
const STORAGE_KEYS = {
  TOKEN: 'app_user_token',
  USER_INFO: 'app_user_info_data'
  // 如果有其他需要存储的常量，可以继续添加
  // SETTINGS: 'app_user_settings'
}

// --- 通用存储方法 (自动处理 JSON) ---

/**
 * 存储数据到本地。
 * @param {string} key 键名
 * @param {*} value 要存储的值
 */
export function set(key, value) {
  try {
    // 如果值是对象或数组，自动将其序列化为 JSON 字符串
    const serializedValue = (typeof value === 'object' && value !== null) ?
      JSON.stringify(value) :
      value
    uni.setStorageSync(key, serializedValue)
  } catch (e) {
    console.error(`Storage set error for key ${key}:`, e)
  }
}

/**
 * 从本地获取数据。
 * @param {string} key 键名
 * @returns {*} 存储的值，如果是 JSON 字符串则自动反序列化
 */
export function get(key) {
  try {
    const value = uni.getStorageSync(key)
    if (value === '' || value === null) {
      return null // 确保在找不到键时返回 null
    }

    // 尝试解析 JSON，如果失败则返回原始值
    try {
      return JSON.parse(value)
    } catch (e) {
      return value
    }
  } catch (e) {
    console.error(`Storage get error for key ${key}:`, e)
    return null
  }
}

/**
 * 移除本地数据。
 * @param {string} key 键名
 */
export function remove(key) {
  try {
    uni.removeStorageSync(key)
  } catch (e) {
    console.error(`Storage remove error for key ${key}:`, e)
  }
}


// --- 业务数据封装：Token ---

export const getToken = () => get(STORAGE_KEYS.TOKEN)

export const setToken = token => set(STORAGE_KEYS.TOKEN, token)

export const removeToken = () => remove(STORAGE_KEYS.TOKEN)

export const hasToken = () => !!getToken()


// --- 业务数据封装：User Info ---

/**
 * 获取完整的用户信息对象。
 * @returns {Object|null} 用户信息对象
 */
export const getUserInfo = () => get(STORAGE_KEYS.USER_INFO)

/**
 * 存储完整的用户信息对象。
 * @param {Object} userInfo - 完整的用户数据对象
 */
export const setUserInfo = userInfo => set(STORAGE_KEYS.USER_INFO, userInfo)

export const removeUserInfo = () => remove(STORAGE_KEYS.USER_INFO)