<template>
  <view class="container">
    <view class="policy-header">
      <text class="title">用户协议 (Terms of Service)</text>
      <text class="subtitle">
        以下《用户协议》适用于您在使用 DaziPal 小程序及相关服务时的行为规范、使用规则、禁止事项、责任限制与用户义务。请您在使用前仔细阅读。
      </text>
    </view>

    <view class="policy-section">
      <view class="section-title">一、服务简介</view>
      <view class="policy-note">
        DaziPal 为用户提供以活动约伴（"搭子"）为核心的内容发布、浏览、聊天与互动功能。本服务仅限年满 18 周岁的用户使用。
      </view>
    </view>

    <view class="policy-section">
      <view class="section-title">二、账户注册与使用</view>
      <view class="policy-list">
        <view class="list-item">用户须保证所提交信息真实、准确、合法。</view>
        <view class="list-item">不得冒用他人身份，不得使用违法头像、昵称、简介或内容。</view>
        <view class="list-item">平台有权因违规、风险或用户举报而限制或停止服务。</view>
      </view>
    </view>

    <view class="policy-section">
      <view class="section-title">三、用户行为规范（社区规范）</view>
      <view class="policy-note">用户在使用平台时不得从事以下行为：</view>
      <view class="policy-list">
        <view class="list-item">发布虚假、违法、低俗、暴力、诈骗或涉黄内容；</view>
        <view class="list-item">发布招揽色情、陪伴、收费约会等内容；</view>
        <view class="list-item">发布带有辱骂、骚扰、歧视等内容；</view>
        <view class="list-item">发布个人隐私信息（包括他人手机号、微信号、身份证等）；</view>
        <view class="list-item">利用平台进行商业推广、拉人头、传销、广告推广（除非经授权）。</view>
      </view>
      <view class="policy-note">平台有权对违规内容进行删除、屏蔽、降权处理，情节严重者可封禁账号。</view>
    </view>

    <view class="policy-section">
      <view class="section-title warning">四、安全提示（线下见面风险提示）</view>
      <view class="policy-note">DaziPal 不对任何线下会面承担责任。</view>
      <view class="policy-list">
        <view class="list-item">线下见面为用户个人选择；请务必保持谨慎。</view>
        <view class="list-item">平台无法保证用户身份真实性、行为可靠性。</view>
        <view class="list-item">如您决定与他人见面，应自行确保安全：选择公共场所、告知朋友行程、不提供隐私信息、不转账、不借钱。</view>
      </view>
      <view class="policy-note warning-text">平台对于因用户自发会面、交易、纠纷、财产损失、人身安全等风险概不承担责任。</view>
    </view>

    <view class="policy-section">
      <view class="section-title">五、内容审核政策</view>
      <view class="policy-note">为维护健康的社区环境，平台将采取以下审核措施：</view>
      <view class="policy-list">
        <view class="list-item">AI 自动审核监测违规词与风险内容；</view>
        <view class="list-item">人工复审删除违法或不当内容；</view>
        <view class="list-item">对重复违规用户采取警告、禁言或封禁；</view>
        <view class="list-item">涉嫌违法犯罪的内容可能移交相关主管部门。</view>
      </view>
    </view>

    <view class="policy-section">
      <view class="section-title">六、免责声明与责任限制</view>
      <view class="policy-list">
        <view class="list-item">平台不保证所有用户的真实性、行为可靠性或内容准确性。</view>
        <view class="list-item">因用户之间互动（包括聊天、线下会面、交易）导致的任何风险、损失、纠纷，均由用户自行承担。</view>
        <view class="list-item">平台可能因维护、突发故障等导致服务中断，对此不承担赔偿责任。</view>
        <view class="list-item">平台有权随时调整功能、规则、逻辑，无需事先通知。</view>
      </view>
    </view>

    <view class="policy-section">
      <view class="section-title">七、用户权利与义务</view>
      <view class="policy-list">
        <view class="list-item">用户有权浏览、发布内容、参与互动。</view>
        <view class="list-item">用户需对自己的言论和行为负责。</view>
        <view class="list-item">用户不得侵害他人权利（例如隐私、肖像、知识产权）。</view>
      </view>
    </view>

    <view class="policy-section">
      <view class="section-title">八、协议更新</view>
      <view class="policy-note">
        平台可能随时更新《用户协议》。更新后的内容一经公布即生效，用户继续使用服务即视为同意。
      </view>
    </view>

  </view>
</template>

<script>
  export default {
    
  }
</script>

<style lang="scss" scoped>
// 定义主题色，与隐私政策保持一致
$primary-color: #fe6a6b; 

.container {
  padding: 40rpx 30rpx;
  background-color: #ffffff;
  min-height: 100vh;
}

// 头部样式 (Header)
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

// 章节容器 (Section Container)
.policy-section {
  margin-bottom: 50rpx;
}

// 章节标题 (Section Title)
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 30rpx;
  padding-bottom: 20rpx;
  border-bottom: 2rpx solid #f0f0f0;
}

// 强调部分（如安全提示）可单独设置颜色
.section-title.warning {
    color: #e6a000; // 警告色
}

// 普通段落/提示信息
.policy-note {
  font-size: 28rpx;
  color: #666;
  line-height: 1.6;
  margin: 20rpx 0;
}

// 警告文字
.policy-note.warning-text {
    color: #e6a000;
    font-weight: bold;
}

// 核心：带圆圈的列表容器 (List Container)
.policy-list {
  padding: 0 0 0 30rpx; 
}

// 核心：列表项 (List Item)
.list-item {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  margin-bottom: 20rpx;
  position: relative; 
  padding-left: 30rpx; // 为圆圈留出间距
  
  // 伪元素创建圆圈
  &::before {
    content: "";
    position: absolute;
    left: 0; 
    top: 16rpx; 
    width: 12rpx;
    height: 12rpx;
    background-color: $primary-color; // 主色调
    border-radius: 50%; 
  }
}
</style>