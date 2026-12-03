<template>
  <view class="custom-nav-bar" :style="{height: `${height}px`}">
    <view class="logo-sub-bar">
      <view class="back-left" @click="goBack">
        <image src="/static/icon/back-left.svg" mode=""></image>
      </view>
      <view class="part-image" v-if="type === '/pages/index/HomeComponent'">
        <image class="flower" src="/static/icon/flower.png" mode=""></image>
        <text>{{title}}</text>
      </view>
      <view class="part-image" v-if="type === '/pages/detail/bannerDetail' || type === '/pages/index/addComponent'">
        <image src="/static/logo.png" mode="heightFix" class="logo-img"></image>
      </view>
      <view class="placeholder">
        1
      </view>
    </view>
  </view>

</template>

<script>
  export default {
    props: {
      height: {
        type: String,
        required: true
      },
      title: {
        type: String,
        default: null
      },
      type: {
        type: String,
        default: null
      }
    },
    methods: {
      goBack() {
        uni.navigateBack()
      }
    }
  }
</script>

<style lang="less" scoped>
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
    background-color: #f8fafc;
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
        margin-left: 20rpx;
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
    margin-right: 40rpx;
  }
</style>