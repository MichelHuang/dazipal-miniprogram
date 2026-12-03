// mixins/tabbarMixin.js
export const tabbarMixin = {
  methods: {
    // 获取 CustomTabBar 的实际高度
    getTabBarHeight() {
      // 关键：必须 in(this.$refs.customTabBar)
      const query = uni.createSelectorQuery().in(this.$refs.customTabBar)

      query.select('.custom-tab-bar') // 子组件真实根节点
        .boundingClientRect(rect => {
          if (rect) {
            this.tabBarHeightPx = rect.height
          } else {
          }
        })
        .exec()

    },
    // 获取导航栏信息
    getInitLogoHeight() {
      const systemInfo = wx.getSystemInfoSync()
      const menuButtonInfo = wx.getMenuButtonBoundingClientRect()
      this.globalData.navBarHeight = systemInfo.statusBarHeight + 36
      this.globalData.menuRight = systemInfo.screenWidth - menuButtonInfo.right
      this.globalData.menuTop = menuButtonInfo.top
      this.globalData.menuHeight = menuButtonInfo.height
    }
  }
}