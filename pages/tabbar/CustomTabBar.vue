<template>
  <view class="custom-tab-bar">
    <view class="tab-content">
      <!-- 使用 v-for 来循环渲染 tab 项 -->
      <view v-for="(item, index) in tabs" :key="index" :class="['tab-item', { 'active': currentTab === item.path }]"
        @click="goToPage(item.path)">

        <view class="icon-wrapper">
          <image :src="currentTab === item.path ? item.activeIcon : item.icon" mode="aspectFit" class="tab-icon">
          </image>

          <view v-if="item.label === '聊天' && unreadCount > 0" class="badge">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </view>
        </view>

        <text :class="['tab-text', { 'active-text': currentTab === item.path }]">{{ item.label }}</text>
      </view>

      <view class="center-placeholder"></view>
    </view>

    <view class="add-button-wrapper">
      <view class="add-button" @click="addNewItem()">
        <image src="/static/icon/add.svg" mode="aspectFit" class="add-icon"></image>
      </view>
    </view>

    <view class="safe-area-bottom"></view>
  </view>
</template>

<script>
  import {
    mapState,
    mapActions
  } from 'vuex'
  import {
    checkLogin
  } from '../../utils/method.js'
  export default {
    props: {
      currentTab: {
        type: String,
        default: 'home'
      }
    },
    computed: {
      // 映射 chat 模块下的 unreadCount
      ...mapState('chat', ['unreadCount'])
    },
    mounted() {
      // 1. 首次加载启动
      this.startMessagePolling();

      // 2. 监听 App 切回到前台
      uni.onAppShow(() => {
        console.log('App 回到前台，重启消息轮询');
        this.startMessagePolling();
      });

      // 3. 监听 App 切到后台（隐藏/锁屏）
      uni.onAppHide(() => {
        console.log('App 切到后台，停止消息轮询');
        this.stopMessagePolling();
      });
    },
    destroyed() {
      // 组件销毁时务必清理，防止内存泄漏
      this.stopMessagePolling();
      // 移除全局监听
      uni.offAppShow();
      uni.offAppHide();
    },
    data() {
      return {
        tabs: [{
            path: '/pages/index/HomeComponent',
            label: '主页',
            icon: '/static/icon/home.png',
            activeIcon: '/static/icon/home-active.png'
          },
          {
            path: '/pages/index/ChatComponent',
            label: '聊天',
            icon: '/static/icon/chat.svg',
            activeIcon: '/static/icon/chat-active.png'
          },
          {
            path: '/pages/index/CollectComponent',
            label: '收藏',
            icon: '/static/icon/collect.svg',
            activeIcon: '/static/icon/collect-active.png'
          },
          {
            path: '/pages/index/SettingsComponent',
            label: '设置',
            icon: '/static/icon/set.svg',
            activeIcon: '/static/icon/set-active.png'
          }
        ]
      }
    },
    methods: {
      ...mapActions('chat', ['startMessagePolling', 'stopMessagePolling']),
      goToPage(page) {
        uni.switchTab({
          url: page
        })
      },
      addNewItem() {
        checkLogin(() => {
          uni.navigateTo({
            url: '/pages/index/addComponent'
          });
        });
      }
    }
  }
</script>

<style lang="less" scoped>
  .custom-tab-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background-color: #ffffff;
    box-shadow: 0 -4rpx 10rpx rgba(0, 0, 0, 0.08);
    z-index: 999;
  }

  .tab-content {
    display: flex;
    justify-content: space-around;
    align-items: flex-start;
    height: 120rpx;
  }

  .safe-area-bottom {
    height: env(safe-area-inset-bottom);
    background-color: #ffffff;
  }

  .tab-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding-top: 16rpx;
    color: #888888;
    font-size: 20rpx;
  }

  .tab-item.active {
    color: #FF6B6B;
  }

  .tab-icon {
    width: 112rpx;
    height: 64rpx;
  }

  .tab-text {
    margin-top: 4rpx;
  }

  .add-button-wrapper {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;
  }

  .add-button {
    width: 100rpx;
    height: 100rpx;
    border-radius: 50%;
    background-color: #FF6B6B;
    display: flex;
    justify-content: center;
    align-items: center;
    margin-top: -50rpx;
    box-shadow: 0 6rpx 12rpx rgba(255, 85, 85, 0.4);
  }

  .add-icon {
    width: 112rpx;
    height: 112rpx;
  }

  .icon-wrapper {
    position: relative;
  }

  .badge {
    position: absolute;
    top: -2rpx;
    right: 22rpx;
    background-color: #ff6b6b;
    color: #fff;
    font-size: 20rpx;
    width: 30rpx;
    height: 30rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 3rpx;
    border: 2rpx solid #fff;
  }
</style>