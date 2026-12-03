import Vue from 'vue'
import Vuex from 'vuex'
import getters from './getters'
// import user from './modules/user'
import chat from './modules/chat.js'

Vue.use(Vuex)

const store = new Vuex.Store({
  modules: { chat },
  getters
})

export default store