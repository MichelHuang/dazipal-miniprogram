<template>
  <view class="container">
    <view class="nav-bar" :style="{ paddingTop: globalData.navBarHeight + 'px' }" @click="goBack">
      <view class="nav-left">
        <text class="iconfont icon-fanhui"></text>
      </view>
      <view class="nav-title">编辑信息</view>
    </view>

    <view class="avatar-content" :style="{
      top: globalData.navBarHeight + 'px'
    }">
      <view class="avatar-section" @click="changeAvatar">
        <image :src="userInfo.avatarUrl" mode="aspectFill" class="avatar-image"></image>
        <view class="edit-icon-badge">
          <uni-icons type="image" color="#ffffff" size="14"></uni-icons>
        </view>
      </view>

      <view class="info-item">
        <text class="label">名字</text>
        <view class="input-wrapper">
          <uni-icons type="person" color="#999999" size="20"></uni-icons>
          <input class="input-field" type="text" placeholder="Type here..." v-model="userInfo.name" />
        </view>
      </view>

      <view class="info-item">
        <text class="label">电话</text>
        <view class="input-wrapper phone-wrapper">
          <uni-icons type="phone" color="#999999" size="20"></uni-icons>

          <picker :value="countryIndex"
            :range="countryList.map(c => `${c.translations.cn} +(${c.phone_code.replace('+','')})`)"
            @change="bindCountryCodeChange">
            <view class="country-code-picker">
              <text class="flag-icon">🇸🇬</text>
              <text class="region-number">
                + {{ (countryCode.phone_code || '').replace('+', '') }}
              </text>
              <uni-icons name="arrowdown" color="#999999" size="16"></uni-icons>
            </view>
          </picker>

          <input class="input-field phone-input-field" type="number" placeholder="8123 4567"
            v-model="userInfo.phoneNumber" :maxlength="countryCode.name === 'China' ? 11 : 15" />
        </view>
      </view>

      <button class="update-btn" :disabled="!canUpdate" @click="handleUpdate">
        更新
      </button>
    </view>
  </view>
</template>

<script>
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  // 模拟的国家/地区数据结构，必须包含您模板中使用的字段
  const mockCountryList = [{
      name: 'China',
      translations: {
        cn: '中国'
      },
      phone_code: '+86'
    },
    {
      name: 'Singapore',
      translations: {
        cn: '新加坡'
      },
      phone_code: '+65'
    },
    {
      name: 'United States',
      translations: {
        cn: '美国'
      },
      phone_code: '+1'
    },
    // ... 更多国家
  ];

  export default {
    mixins: [tabbarMixin],
    data() {
      return {
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        userInfo: {
          avatarUrl: 'https://via.placeholder.com/100x100.png?text=User', // 默认头像
          name: '张三',
          phoneNumber: '81234567', // 示例手机号
        },

        // 电话 Picker 相关数据
        countryList: mockCountryList,
        countryIndex: 0,
        countryCode: {}, // 当前选中的区号对象
      }
    },
    onLoad() {
      this.getInitLogoHeight()
    },
    computed: {
      // 验证手机号格式是否正确
      isPhoneNumberValid() {
        const num = (this.userInfo.phoneNumber || '').trim();
        if (this.countryCode.name === 'China') {
          // 中国：严格11位数字
          return /^\d{11}$/.test(num);
        }
        // 通用国际规则：6~15位数字
        return /^\d{6,15}$/.test(num);
      },

      // 验证姓名是否非空 (简单示例)
      isNameValid() {
        return (this.userInfo.name || '').trim().length > 0;
      },

      // “更新”按钮是否可点击/激活
      canUpdate() {
        // 简单判断：姓名和电话号码都有效时可更新
        return this.isNameValid && this.isPhoneNumberValid;
      }
    },

    methods: {
      // 初始化默认国家/地区 (在组件加载时调用)
      initDefaultCountry() {
        // 查找默认国家 (例如：中国或新加坡)
        const defaultName = 'Singapore'; // 假设默认显示新加坡
        const index = this.countryList.findIndex(item => item.name === defaultName);

        this.countryIndex = index !== -1 ? index : 0;
        this.countryCode = this.countryList[this.countryIndex];
      },

      // Picker 改变事件
      bindCountryCodeChange(e) {
        const index = e.detail.value;
        this.countryIndex = index;
        this.countryCode = this.countryList[index];
        // 切换区号后，可以清空手机号让用户重新输入
        // this.userInfo.phoneNumber = ''; 
      },

      // 点击头像，触发更换头像逻辑
      changeAvatar() {
        uni.chooseImage({
          count: 1,
          success: (res) => {
            this.userInfo.avatarUrl = res.tempFilePaths[0];
            // 实际应用中：调用上传接口
          }
        });
      },

      // 点击更新按钮
      handleUpdate() {
        if (!this.canUpdate) {
          uni.showToast({
            title: '请检查输入信息是否完整正确',
            icon: 'none'
          });
          return;
        }

        // TODO: 调用 API 提交更新信息
        uni.showLoading({
          title: '更新中...'
        });
        console.log('提交用户信息更新:', this.userInfo);

        setTimeout(() => {
          uni.hideLoading();
          uni.showToast({
            title: '信息更新成功',
            icon: 'success'
          });
          // uni.navigateBack(); 
        }, 1500);
      }
    },

    mounted() {
      this.initDefaultCountry();
    }
  }
</script>

<style lang="less" scoped>
  @primary-pink: #f4625b; // 更新按钮的红色
  @border-color: #e0e0e0;

  .container {
    padding: 0 40rpx 80rpx;
    background-color: #f8fafc;
    min-height: 100vh;
  }

  /* 导航栏 */
  .nav-bar {
    position: fixed;
    top: -25rpx;
    left: 0;
    width: 100%;
    z-index: 100;
    display: flex;
    align-items: center;
    height: 88rpx;
    /* 导航栏标准高度 */
    padding: 0 30rpx;
    background-color: #f8fafc;
    box-sizing: border-box;

    .nav-left {
      display: flex;
      align-items: center;
      margin-right: 10rpx;

      .iconfont {
        font-size: 44rpx;
      }
    }

    .nav-title {
      font-size: 34rpx;
      font-weight: 500;
    }
  }

  .avatar-content {
    position: absolute;
    left: 0;
    right: 0;
    padding: 40rpx;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    background-color: #f8fafc;
  }

  // -------------------
  // 导航栏部分 (根据图片模拟，但未写逻辑，仅作视觉占位)
  // -------------------
  .top-header {
    display: flex;
    align-items: center;
    font-size: 36rpx;
    font-weight: bold;
    height: 88rpx;
    padding-top: var(--status-bar-height);
    padding-bottom: 20rpx;

    .back-icon {
      font-size: 40rpx;
      margin-right: 20rpx;
    }
  }

  // -------------------
  // 头像区域
  // -------------------
  .avatar-section {
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 60rpx 0 80rpx;
    position: relative;
    width: 200rpx; // 占位宽度
    height: 200rpx; // 占位高度
    margin-left: auto;
    margin-right: auto;
  }

  .avatar-image {
    width: 200rpx;
    height: 200rpx;
    border-radius: 50%;
    background-color: #f0f0f0;
    border: 1rpx solid @border-color;
  }

  .edit-icon-badge {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 48rpx;
    height: 48rpx;
    border-radius: 50%;
    background-color: @primary-pink;
    display: flex;
    justify-content: center;
    align-items: center;
    border: 4rpx solid #ffffff; // 模拟白边
  }

  // -------------------
  // 信息输入项
  // -------------------
  .info-item {
    margin-bottom: 50rpx;

    .label {
      font-size: 30rpx;
      color: #333333;
      font-weight: bold;
      margin-bottom: 20rpx;
      display: block;
    }
  }

  .input-wrapper {
    display: flex;
    align-items: center;
    background-color: #fff;
    height: 100rpx;
    border-radius: 50rpx;
    padding: 0 30rpx;
    box-sizing: border-box;
    border: 1rpx solid rgb(226, 232, 240); // 默认透明边框

    // 聚焦时的样式或错误提示样式
    &:focus-within {
      border-color: @primary-pink;
    }
  }

  .input-field {
    flex: 1;
    height: 100%;
    line-height: 1; // 解决部分端输入框内文字偏上或偏下问题
    padding-left: 20rpx;
    font-size: 30rpx;
  }

  // -------------------
  // 电话输入项特殊样式
  // -------------------
  .phone-wrapper {

    // 电话图标和区号选择区域
    .country-code-picker {
      display: flex;
      align-items: center;
      padding: 0 10rpx;
      flex-shrink: 0; // 不被压缩

      .flag-icon {
        margin-right: 10rpx;
        font-size: 36rpx; // 模拟国旗大小
      }

      .region-number {
        font-size: 30rpx;
        color: #333;
        margin-right: 10rpx;
      }
    }

    .phone-input-field {
      padding-left: 10rpx; // 区号选择器后面紧跟着输入框
    }
  }

  // -------------------
  // 更新按钮
  // -------------------
  .update-btn {
    width: 100%;
    height: 100rpx;
    line-height: 100rpx;
    border-radius: 50rpx;
    font-size: 28rpx;
    color: #ffffff;
    background-color: @primary-pink;
    margin-top: 100rpx;

    &[disabled] {
      // 禁用时颜色稍浅
      background-color: lighten(@primary-pink, 15%) !important;
      opacity: 0.8;
    }
  }
</style>