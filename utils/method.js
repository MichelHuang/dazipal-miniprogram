import { getToken } from './token.js'
// 缓存函数，设置或获取缓存值，带有过期时间戳
export function cache(key, value, seconds) {
  // 获取当前时间戳，单位为秒
  const timestamp = Date.now()
  // 如果key为空，直接返回
  if (!key) {
    return
  }
  // 如果value为空，表示获取缓存
  if (value === null) {
    // 获取缓存值，并按照"|"分割成数组
    const val = uni.getStorageSync(key)
    const tmp = val.split('|')
    console.log('val', val)
    // 如果数组的第二个元素不存在或者小于等于当前时间戳，表示缓存已过期，删除缓存并返回空字符串
    if (!tmp[1] || timestamp >= parseInt(tmp[1])) {
      uni.removeStorageSync(key)
      uni.removeStorageSync('userInfo')
      return ''
    }
    // 否则表示缓存未过期，返回数组的第一个元素，即缓存值
    else {
      return tmp[0]
    }
  }
  // 如果value不为空，表示设置缓存
  else {
    // 如果seconds为空，则使用默认值2天，否则使用传入的值
    const expire = seconds ? timestamp + seconds * 1000 : timestamp + 72 * 60 * 60 * 1000
    // 将缓存值和过期时间戳用"|"连接成一个字符串，并存入缓存
    value = `${value}|${expire}`
    // console.log('value', value)
    uni.setStorageSync(key, value)
  }
}

/**
 * 将 MM/DD/YY 或 MM/DD/YYYY 格式的日期和 timeStr (如 9am) 转换为秒级时间戳。
 * @param {string} dateStr 格式为 MM/DD/YY 或 MM/DD/YYYY，例如 '12/01/25'
 * @param {string} timeStr 格式为 '9am', '10pm', '10:00am' 等
 * @returns {number} 秒级时间戳，失败返回 0
 */
export function getPushTimeInSeconds(dateStr, timeStr) {
  if (!dateStr || !timeStr) {
    return 0
  }

  // --- 辅助函数：将 '9am', '10pm' 转换为 24 小时制的小时字符串 (如 '09', '22') ---
  const convertTimeTo24H = tStr => {
    if (!tStr) return '00'
    // 清理字符串，并获取数字部分
    const cleanTime = tStr.toLowerCase().replace(/ /g, '').replace(/\./g, '')
    const isPM = cleanTime.includes('pm')
    const isAM = cleanTime.includes('am')

    // 提取小时数。兼容 '10am' 或 '10:00am' 的情况
    let hourStr = cleanTime.replace('am', '').replace('pm', '')
    if (hourStr.includes(':')) {
      hourStr = hourStr.split(':')[0]
    }
    let hour = parseInt(hourStr, 10)

    if (isNaN(hour)) return '00'

    if (isPM) {
      // PM 且不是 12pm (中午)
      if (hour !== 12) hour += 12
    } else if (isAM && hour === 12) {
      hour = 0 // 12am 是午夜 00:00
    }
    
    return hour.toString().padStart(2, '0')
  }
  // ------------------------------------------------------------------------

  const parts = dateStr.split('/')
  if (parts.length !== 3) {
    console.error('日期格式错误，预期 MM/DD/YY:', dateStr)
    return 0
  }

  // 🌟 修复点 1: 确保按 MM/DD/YY 顺序取值
  const month = parts[0] // 月
  const day = parts[1] // 日
  let year = parts[2] // 年

  // 补全两位年份为四位年份
  if (year.length === 2) {
    year = '20' + year
  }

  // 🌟 修复点 2: 转换为 ISO 标准格式 YYYY-MM-DDTHH:mm:ss
  // 这是最健壮的日期时间字符串格式
  const standardDateStr = `${year}-${month}-${day}`
  const time24H = convertTimeTo24H(timeStr)

  // 组合完整的日期时间字符串 (YYYY-MM-DDTHH:mm:ss 格式)
  const fullDateTimeString = `${standardDateStr}T${time24H}:00:00`
  
  console.log('尝试解析的日期时间字符串:', fullDateTimeString)

  // 转换为 Date 对象并获取时间戳
  const dateObject = new Date(fullDateTimeString)

  // 检查是否是有效的日期
  if (isNaN(dateObject.getTime())) {
    console.error('日期时间解析无效 (请检查格式):', fullDateTimeString)
    return 0
  }

  // 转换为秒级时间戳 (毫秒 / 1000 并取整)
  return Math.floor(dateObject.getTime() / 1000)
}


/**
 * 兴趣标签的常量映射表。
 * 每个标签的 value 对应 2 的幂，用于位运算。
 */
export const INTEREST_TAGS = [
  // Bit 0: 咖啡店 (2^0 = 1)
  {
    name: '咖啡店',
    value: 0
  },
  // Bit 1: K-Pop (2^1 = 2)
  {
    name: 'K-Pop',
    value: 1
  },
  // Bit 2: 拍照 (2^2 = 4)
  {
    name: '拍照',
    value: 2
  },
  // Bit 3: 逛街 (2^3 = 8)
  {
    name: '逛街',
    value: 3
  },
  // Bit 4: 美术馆 (2^4 = 16)
  {
    name: '美术馆',
    value: 4
  },
  // Bit 5: 景点 (2^5 = 32)
  {
    name: '景点',
    value: 5
  },
  // Bit 6: 爬山 (2^6 = 64)
  {
    name: '爬山',
    value: 6
  },
  // Bit 7: 医美 (2^7 = 128)
  {
    name: '医美',
    value: 7
  },
  // Bit 8: 演唱会 (2^8 = 256)
  {
    name: '演唱会',
    value: 8
  },
  // Bit 9: 打卡 (2^9 = 512)
  {
    name: '打卡',
    value: 9
  },
 {
   name: '拼房',
   value: 10
 },
 {
   name: '拼车',
   value: 11
 },
 {
   name: '约饭',
   value: 12
 },
 {
   name: '追星',
   value: 13
 },
 {
   name: '团签',
   value: 14
 },
 {
   name: '其它',
   value: 15
 }
].map(item => ({
  name: item.name,
  powerOfTwo: 1 << item.value // 预先计算 2 的幂
}))

/**
 * @description 将 interests 位运算值解析成对应的标签数组
 * @param {number} interestsValue 后台返回的 interests 值 (e.g., 513)
 * @returns {Array<string>} 标签名称数组 (e.g., ['咖啡店', '打卡'])
 */
export function decodeInterests(interestsValue) {
  if (typeof interestsValue !== 'number' || interestsValue <= 0) {
    return []
  }

  const tags = []
  // 直接使用导出的常量
  for (const tag of INTEREST_TAGS) {
    // 使用位运算判断 (interestsValue & 2^n) === 2^n
    if ((interestsValue & tag.powerOfTwo) === tag.powerOfTwo) {
      tags.push(tag.name)
    }
  }
  return tags
}

// src/utils/dateUtils.js (或你指定的 methods.js)

/**
 * 将时间戳拆分为格式化的日期和时间字符串。
 * @param {number} timestamp - 秒级或毫秒级时间戳。
 * @param {string} dateStyle - 日期格式（如 'YYYY年MM月DD日'）。
 * @param {string} timeStyle - 时间格式（如 'HH:MM AM/PM'）。
 * @returns {{date: string, time: string}} 包含格式化日期和时间的两个字段的对象。
 */
export function formatPushDateTime(timestamp) {
  if (!timestamp) {
    return {
      date: '未知日期',
      time: '未知时间'
    }
  }

  // 假设 pushTime 是秒级时间戳，需要乘以 1000 转换为毫秒
  // 如果后台返回的是毫秒级，则移除 * 1000
  const date = new Date(timestamp * 1000)

  // --- 日期部分格式化 (目标格式: MM/DD/YY, 例如: 10/27/25) ---
  const year = date.getFullYear() % 100 // 获取年份后两位 (2025 -> 25)
  const yearShort = year.toString().padStart(2, '0') // 确保是两位数

  // 月份 (0-11，所以需要 +1)
  const month = (date.getMonth() + 1).toString().padStart(2, '0')

  // 日期
  const day = date.getDate().toString().padStart(2, '0')

  // 组合成 MM/DD/YY 格式
  const formattedDate = `${month}/${day}/${yearShort}`

  // --- 时间部分格式化 (例如: 4:00 PM) ---
  let hours = date.getHours()
  const minutes = date.getMinutes().toString().padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'

  // 转换为 12 小时制
  hours = hours % 12
  hours = hours ? hours : 12 // 0 点显示为 12

  // 最终时间格式：例如 "4:00 PM"
  const formattedTime = `${hours}:${minutes} ${ampm}`

  return {
    date: formattedDate,
    time: formattedTime
  }
}

export function checkLogin(callback) {
  const token = getToken('user_token')
  
  if (!token) {
    // 弹出提示框
    uni.showModal({
      title: '提示',
      content: '您尚未登录，请先登录以继续操作',
      confirmText: '去登录',
      cancelText: '取消',
      confirmColor: '#ff6b6b',
      success: res => {
        if (res.confirm) {
          // 用户点击了确定，跳转到登录页
          uni.navigateTo({ url: '/pages/login/index' })
        } else if (res.cancel) {
          // 用户点击了取消，可以根据需要处理
          console.log('用户取消登录')
        }
      }
    })
    return false
  }

  // 如果有 token，执行回调
  if (callback) callback()
  return true
}