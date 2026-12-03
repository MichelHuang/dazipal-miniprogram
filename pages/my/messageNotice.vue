<template>
  <view class="container">
    <view class="msg-container">
      <view class="text">
        同意推送通知
      </view>
      <view class="switch">
        <van-switch :checked="checked" size="48rpx" active-color="#17db4e" inactive-color="#ccc" @change="onChange"/>
      </view>
    </view>
  </view>
</template>

<script>
  export default {
    data() {
      return {
        checked: false
      }
    },
    methods: {
      onChange(e) {
        this.checked = e.detail
      }
    }
  }
</script>

<style lang="less" scoped>
  .container {
    padding: 40rpx;
    min-height: 100vh;
    background-color: #f8fafc;

    .msg-container {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 24rpx;
      border-radius: 30rpx;
      font-size: 32rpx;
      background-color: #fff;
    }
  }
</style>