<template>
  <view class="content">
    <view class="custom-nav-bar" :style="{height: `${globalData.navBarHeight}px`}">
      <view class="logo-bar" v-if="!subType">
        <image src="/static/logo.png" mode="heightFix" class="logo-img"></image>
      </view>
      <view class="logo-sub-bar" v-if="subType">
        <view class="back-left" @click="goBack">
          <image src="/static/icon/back-left.svg" mode=""></image>
        </view>
        <view class="part-image">
          <image class="flower" src="/static/icon/flower.png" mode=""></image>
          <text>{{title}}</text>
        </view>
        <view class="placeholder">
          1
        </view>
      </view>
    </view>

    <scroll-view scroll-y :scroll-top="scrollTopValue" class="main-content-area" :style="{
    bottom: tabBarHeightPx + 'px',
    top: globalData.navBarHeight + 'px'
  }">
      <HomeComponent ref="homeContent1" v-if="currentTab === 'home' && !subType" @uptoGrid="uptoGrid" />
      <HomeDetailComponent ref="homeContent" v-if="currentTab === 'home' && subType === 'home-grid'" :type="subType" />
      <ChatComponent v-if="currentTab === 'chat'" />
      <CollectComponent v-if="currentTab === 'collect'" />
      <SettingsComponent v-if="currentTab === 'settings'" />
    </scroll-view>

    <CustomTabBar ref="customTabBar" :currentTab="currentTab" @changeTab="handleTabChange" />
  </view>
</template>

<script>
  import CustomTabBar from '../tabbar/CustomTabBar.vue';
  import ChatComponent from './ChatComponent.vue'
  import CollectComponent from './CollectComponent.vue'
  import HomeComponent from './HomeComponent.vue'
  import SettingsComponent from './SettingsComponent.vue'
  import HomeDetailComponent from '../../pages/detail/index.vue'
  export default {
    data() {
      return {
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        currentTab: 'home',
        // 新增：用于存储底部 TabBar 的实际高度
        tabBarHeightPx: 0,
        subType: '',
        title: '',
        scrollTopValue: 0
      }
    },
    components: {
      HomeComponent,
      HomeDetailComponent,
      ChatComponent,
      CollectComponent,
      SettingsComponent,
      CustomTabBar
    },
    onLoad() {
      this.getInitLogoHeight() // 自适应导航栏logo高度
    },
    // 在组件渲染完毕后执行
    onReady() {
      this.$nextTick(() => {
        this.getTabBarHeight()
      })
    },
    methods: {
      goBack() {
        // 获取当前滚动位置
        uni.createSelectorQuery()
          .in(this)
          .select('.main-content-area')
          .scrollOffset(scrollInfo => {
            // 直接滚动到顶部
            this.scrollTopValue = scrollInfo.scrollTop; // 先设置当前值
            this.$nextTick(() => {
              this.scrollTopValue = 0; // 然后设置为0回到顶部
            });
            // 重置状态
            this.subType = '';
            this.title = '';
          }).exec();
      },
      // 新增：获取 CustomTabBar 的实际高度
      getTabBarHeight() {
        // 关键：必须 in(this.$refs.customTabBar)
        const query = uni.createSelectorQuery().in(this.$refs.customTabBar);

        query.select('.custom-tab-bar') // 子组件真实根节点
          .boundingClientRect(rect => {
            if (rect) {
              // console.log('TabBar 高度 =', rect.height);
              this.tabBarHeightPx = rect.height;
            } else {
              // console.log('未获取到高度');
            }
          })
          .exec();
      },
      getInitLogoHeight() {
        const that = this;
        // 获取系统信息
        const systemInfo = wx.getSystemInfoSync();
        // 胶囊按钮位置信息
        const menuButtonInfo = wx.getMenuButtonBoundingClientRect();
        // 导航栏高度 = 状态栏高度 + 44
        that.globalData.navBarHeight = systemInfo.statusBarHeight + 36;
        that.globalData.menuRight = systemInfo.screenWidth - menuButtonInfo.right;
        that.globalData.menuTop = menuButtonInfo.top;
        that.globalData.menuHeight = menuButtonInfo.height;
      },
      uptoGrid(res) {
        // 获取当前滚动位置
        uni.createSelectorQuery()
          .in(this)
          .select('.main-content-area')
          .scrollOffset(scrollInfo => {
            // 直接滚动到顶部
            this.scrollTopValue = scrollInfo.scrollTop; // 先设置当前值
            this.$nextTick(() => {
              this.scrollTopValue = 0; // 然后设置为0回到顶部
            });
            // 重置状态
            this.currentTab = res.type
            this.subType = res.subType
            this.title = res.title
          }).exec();
      },
      handleTabChange(tabName) {
        this.currentTab = tabName;
        this.subType = ''
      }
    }
  }
</script>

<style lang="less" scoped>
  .content {
    /* 确保整个页面都是 100% 高度 */
    min-height: 100vh;
    background-color: #f8fafc;

    /* 顶部自定义导航栏容器 */
    .custom-nav-bar {
      position: fixed;
      left: 0;
      right: 0;
      /* 固定在顶部 */
      /* 状态栏高度 + 导航栏标准高度 */
      /* 使用 uni.getSystemInfoSync() 获取 statusBarHeight 更准确，但这里先用变量占位 */
      // 假设状态栏高度为 44px (88rpx)，导航栏高度为 44px (88rpx)
      z-index: 1001;
      /* 确保在最顶层 */
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
    }

    /* 实际 Logo 和文字所在的区域 (高度 88rpx) */
    .logo-bar {
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .logo-sub-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 30rpx;

      .back-left {
        width: 40rpx;
        height: 40rpx;
        padding-bottom: 10rpx;

        image {
          width: 100%;
          height: 100%;
        }
      }

      .part-image {
        display: flex;
        align-items: center;

        .flower {
          width: 45rpx;
          height: 45rpx;
        }

        text {
          font-size: 36rpx;
          font-weight: bold;
          color: #ff6b6b;
          margin-left: 28rpx;
        }
      }

      .placeholder {
        opacity: 0;
      }
    }

    /* Logo 图片样式 */
    .logo-img {
      // 原型图中 logo 相对较小，这里估算其高度
      height: 50rpx;
      width: auto;
      /* 保持图片比例 */
      margin-right: 8rpx;
    }

    /* 主内容区域 - 核心修改在这里 */
    .main-content-area {
      position: absolute;
      left: 0;
      right: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
  }
</style>