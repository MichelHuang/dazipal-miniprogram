import { getMsgCount } from '../../api/chat'
import { getUserInfo } from '../../utils/storage'
import { getToken } from '../../utils/token.js' // 确保引入获取 token 的方法

const state = {
  unreadCount: 0,
  timer: null
}

const mutations = {
  SET_UNREAD_COUNT(state, count) {
    state.unreadCount = count
  },
  SET_TIMER(state, timer) {
    state.timer = timer
  }
}

const actions = {
  // 1. 获取消息数量的核心逻辑
  async fetchUnreadCount({ commit }) {
    const token = getToken() // 从 token.js 获取
    const userInfo = getUserInfo()
    
    // 关键优化：如果没有 token 或用户信息，直接终止，防止报 401 错误
    if (!token || !userInfo || !userInfo.id) {
      console.warn('未登录或 Token 缺失，跳过消息查询');
      return
    }

    try {
      const res = await getMsgCount({
        recipientId: userInfo.id,
        msgState: 0
      })
      // 根据你的请求封装，通常结果在 res 或 res.data 中
      if (res && res.code === 200) {
         commit('SET_UNREAD_COUNT', res.data || 0)
      }
    } catch (e) {
      // 如果捕获到 401 错误，通常说明 token 过期，应停止轮询
      if (e.statusCode === 401) {
        console.error('Token 失效，停止轮询');
        // dispatch('stopMessagePolling') // 可选：静默停止
      }
    }
  },

  // 2. 开启轮询
  startMessagePolling({ dispatch, commit, state }) {
    if (state.timer) return 

    // 立即执行一次
    dispatch('fetchUnreadCount')
    
    // 每 5 秒执行一次
    const timer = setInterval(() => {
      dispatch('fetchUnreadCount')
    }, 5000)
    
    commit('SET_TIMER', timer)
  },

  // 3. 关闭轮询
  stopMessagePolling({ commit, state }) {
    if (state.timer) {
      clearInterval(state.timer)
      commit('SET_TIMER', null)
    }
  },

  /**
   * 💡 解决顺序奇怪的问题：
   * 将 App 前后台切换的监听移出 Vuex Action（Action不支持生命周期）
   * 建议在 App.vue 的 onShow/onHide 中调用以下 Action
   */
  handleAppVisibilityChange({ dispatch }, status) {
    if (status === 'show') {
      console.log('App 回到前台，尝试重启轮询');
      dispatch('startMessagePolling');
    } else {
      console.log('App 切到后台，停止轮询');
      dispatch('stopMessagePolling');
    }
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}