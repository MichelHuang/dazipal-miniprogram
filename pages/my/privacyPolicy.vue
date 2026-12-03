<template>
  <view class="container">
    <view class="policy-header">
      <text class="title">隐私政策 (Privacy Policy)</text>
      <text class="subtitle">本《隐私政策》说明我们如何收集、使用、存储、共享及保护您的个人信息。</text>
    </view>

    <view class="policy-section">
      <view class="section-title">一、我们收集的信息</view>

      <view class="policy-list">
        <view class="list-item">注册信息：如昵称、头像、性别、国家/地区信息等。</view>
        <view class="list-item">使用数据：浏览行为、发布内容、互动记录、举报记录等。</view>
        <view class="list-item">设备信息：操作系统、设备型号、语言、IP、网络状态等。</view>
        <view class="list-item">必要权限：如位置（仅在用户同意时）、相册、摄像头权限。</view>
      </view>
      <view class="policy-note">我们不会收集您的身份证号、银行资料、手机号、微信号等未授权信息。</view>
    </view>

    <view class="policy-section">
      <view class="section-title">二、我们如何使用您的信息</view>
      <view class="policy-note">用于以下目的：</view>

      <view class="policy-list">
        <view class="list-item">提供核心功能（发帖、聊天、推荐等）；</view>
        <view class="list-item">审核与过滤违规内容；</view>
        <view class="list-item">改善服务体验；</view>
        <view class="list-item">保障平台安全；</view>
        <view class="list-item">履行法律法规要求。</view>
      </view>
      <view class="policy-note">我们不会将信息出售或用于未经授权的商业用途。</view>
    </view>

    <view class="policy-section">
      <view class="section-title">三、跨境传输</view>
      <view class="policy-note">如服务器位于境外（如香港），用户信息可能会跨境传输。我们将采取加密与访问控制措施确保数据安全。</view>
    </view>

    <view class="policy-section">
      <view class="section-title">四、信息共享</view>
      <view class="policy-note">我们不会向任何第三方提供、出售用户个人信息，除以下情况：</view>

      <view class="policy-list">
        <view class="list-item">经您明确同意；</view>
        <view class="list-item">基于法律法规要求；</view>
        <view class="list-item">执法机关提出合规请求；</view>
        <view class="list-item">为保护平台或用户安全；</view>
        <view class="list-item">向合作伙伴提供去标识化的数据用于统计或服务改进。</view>
      </view>
    </view>

    <!--    <view class="policy-section final-consent">
      <view class="policy-note">如您点击“同意”，即表示您已阅读并理解以上内容。</view>
    </view> -->

  </view>
</template>

<script>
  export default {

  }
</script>

<style lang="scss" scoped>
  // 定义主题色
  $primary-color: #ff6b6b; // 您的应用主色调

  .container {
    padding: 40rpx 30rpx;
    background-color: #ffffff;
    min-height: 100vh;
  }

  // 头部样式
  .policy-header {
    margin-bottom: 50rpx;

    .title {
      display: block;
      font-size: 38rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 20rpx;
    }

    .subtitle {
      display: block;
      font-size: 28rpx;
      color: #666;
      line-height: 1.6;
    }
  }

  // 章节样式
  .policy-section {
    margin-bottom: 50rpx;
  }

  .section-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 30rpx;
    // 给标题添加下划线或底部边框，增加层次感
    padding-bottom: 20rpx;
    border-bottom: 2rpx solid #f0f0f0;
  }

  .policy-note {
    font-size: 28rpx;
    color: #666;
    line-height: 1.6;
    margin-top: 20rpx;
  }

  // 核心：带圆圈的列表样式
  .policy-list {
    padding: 0 0 0 30rpx; // 列表整体左侧留出圆圈和缩进空间
  }

  .list-item {
    font-size: 28rpx;
    color: #333;
    line-height: 1.6;
    margin-bottom: 20rpx;
    position: relative; // 必须设置相对定位以容纳伪元素
    padding-left: 30rpx; // 为圆圈留出间距

    // 使用伪元素创建圆圈
    &::before {
      content: "";
      position: absolute;
      left: 0; // 定位到 padding-left 留出的空间
      top: 16rpx; // 调整垂直位置，使其与文字居中
      width: 12rpx;
      height: 12rpx;
      background-color: $primary-color; // 使用主色调
      border-radius: 50%; // 创建圆形
    }
  }

  .final-consent {
    margin-top: 60rpx;

    .policy-note {
      font-weight: bold;
      color: $primary-color;
      text-align: center;
    }
  }
</style>