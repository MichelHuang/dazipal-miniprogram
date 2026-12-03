<template>
  <view class="container">
    <AgreementModal 
      :visible.sync="modalVisible" 
      :type="currentModalType"
      @confirm-agreement="handleAgreementConfirmed" 
    />

    <view class="input-area">
      <view class="input-row phone-input-row">
        <picker :value="countryIndex"
          :range="countryList.map(c => `${c.translations.cn} +(${c.phone_code.replace('+','')})`)"
          @change="bindCountryCodeChange">
          <view class="country-code-picker">
            <text class="region-number">
              + {{ (countryCode.phone_code || '').replace('+','') }}
            </text>
            <van-icon name="arrow-down" custom-class="left" />
          </view>
        </picker>

        <input class="input-field phone-input" type="number" placeholder="请输入手机号" v-model="phoneNumber"
          maxlength="11" />
      </view>

      <view class="input-row code-input-row">
        <input class="input-field" type="number" placeholder="请输入验证码" v-model="verifyCode" maxlength="6" />
        <text class="send-code-btn" :class="{ 'disabled': !canSendCode }" @click="sendVerifyCode">
          {{ codeCountdown > 0 ? `${codeCountdown}s 后重发` : '发送验证码' }}
        </text>
      </view>
    </view>

    <button class="login-btn" :class="{ 'active': canLogin }" @click="handleLogin">
      登录
    </button>

    <view class="agreement-section">
      <view class="tip-text">如需继续操作，请先同意以下必选条款：</view>

      <view class="checkbox-item">
        <van-checkbox checked-color="#ff6b6b" :value="agreement1Checked" shape="square" @change="toggleAgreement(1)"
          icon-size="30rpx" custom-class="checkbox">
        </van-checkbox>
        <text class="checkbox-label">
          <text class="required">(必选)</text> 我已阅读、理解并同意<text class="link"
            @click.stop="openModal('privacy')">《隐私政策》</text>和<text class="link"
            @click.stop="openModal('terms')">《用户协议》</text>。
        </text>
      </view>

      <view class="checkbox-item">
        <van-checkbox checked-color="#ff6b6b" :value="agreement2Checked" shape="square" @change="toggleAgreement(2)"
          icon-size="30rpx" custom-class="checkbox">
        </van-checkbox>
        <text class="checkbox-label">
          <text class="required">(必选)</text>我同意DaziPal为提供服务之目的，收集、使用并处理我的个人信息。
        </text>
      </view>

      <view class="checkbox-item">
        <van-checkbox checked-color="#ff6b6b" :value="agreement3Checked" shape="square" @change="toggleAgreement(3)"
          icon-size="30rpx" custom-class="checkbox">
        </van-checkbox>
        <text class="checkbox-label">
          <text class="required">(必选)</text>如为跨境服务提供所需，我同意DaziPal将我的个人信息转移至境外服务器（如适用），并知悉可按照<text class="link"
            @click.stop="openModal('privacy')">《隐私政策》</text>中提供的方式行使相关个人信息权利。
        </text>
      </view>
    </view>
  </view>
</template>

<script>
  // 导入 AgreementModal 组件
  import AgreementModal from '../my/AgreementModal.vue';

  // 假设您有一个区域码列表文件
  import countryCodes from '../../utils/area-list.json';

  // 简单的手机号校验正则，根据实际需求调整
  const PHONE_REGEX = /^\+?[1-9]\d{1,14}$/;

  export default {
    components: {
      AgreementModal
    },
    data() {
      return {
        phoneNumber: '',
        verifyCode: '',
        codeCountdown: 0, // 倒计时秒数
        timer: null, // 计时器实例

        agreement1Checked: false, // 协议 1: 协议和政策
        agreement2Checked: false, // 协议 2: 个人信息处理
        agreement3Checked: false, // 协议 3: 跨境传输

        // 弹窗状态
        modalVisible: false,
        currentModalType: 'privacy', // 'privacy' 或 'terms'

        countryList: countryCodes, // 国家/地区 + 区号列表
        countryIndex: 0,
        countryCode: {} // 默认第一个
      }
    },
    computed: {
      // 🌟 辅助计算属性：判断协议是否都选中
      isAgreementChecked() {
        return this.agreement1Checked && this.agreement2Checked && this.agreement3Checked;
      },
      // 验证手机号格式是否正确 (这里简单判断11位数字)
      isPhoneNumberValid() {
        const num = (this.phoneNumber || '').trim();
        if (this.countryCode.name === 'China') {
          return /^\d{11}$/.test(num);
        }
        // 通用国际规则：6~15位数字（符合 E.164 标准）
        return /^\d{6,15}$/.test(num);
      },

      // 是否可以点击发送验证码按钮 (必须有手机号且不在倒计时中)
      canSendCode() {
        return this.isPhoneNumberValid && this.codeCountdown === 0;
      },

      // 登录按钮是否可点击/高亮 (只受手机号、验证码都满足控制)
      canLogin() {
        const isInputComplete = this.isPhoneNumberValid && this.verifyCode.length >= 4; // 假设验证码至少4位
        return isInputComplete;
      }
    },
    onLoad() {
      this.initDefaultCountry()
    },

    methods: {
      // 💥 新增：打开协议弹窗
      openModal(type) {
        this.currentModalType = type;
        this.modalVisible = true;
      },

      // 💥 新增：处理弹窗内点击“同意”按钮的回调
      handleAgreementConfirmed(type) {
        // 统一勾选所有协议
        this.agreement1Checked = true;
        this.agreement2Checked = true;
        this.agreement3Checked = true;
      },

      initDefaultCountry() {
        const index = this.countryList.findIndex(item => item.name === 'China')
        this.countryIndex = index !== -1 ? index : 0
        this.countryCode = this.countryList[this.countryIndex]
      },
      // 协议切换 (已修改为支持三个协议)
      toggleAgreement(num) {
        if (num === 1) {
          this.agreement1Checked = !this.agreement1Checked;
        } else if (num === 2) {
          this.agreement2Checked = !this.agreement2Checked;
        } else if (num === 3) {
          this.agreement3Checked = !this.agreement3Checked;
        }
      },
      bindCountryCodeChange(e) {
        this.countryIndex = e.detail.value;
        this.countryCode = this.countryList[this.countryIndex];
      },
      countryRange() {},

      // 触发发送验证码 (逻辑保持不变，不检查协议)
      sendVerifyCode() {
        if (!this.canSendCode) {
          if (!this.isPhoneNumberValid) {
            uni.showToast({
              title: '请输入正确的手机号码',
              icon: 'none'
            });
          }
          return;
        }
        
        // 1. 调用发送验证码 API
        console.log(`发送验证码到 +${this.countryCode.value} ${this.phoneNumber}...`);
        uni.showToast({
          title: '验证码已发送',
          icon: 'success'
        });

        // 2. 启动倒计时
        this.codeCountdown = 60;
        this.timer = setInterval(() => {
          if (this.codeCountdown > 0) {
            this.codeCountdown--;
          } else {
            clearInterval(this.timer);
            this.timer = null;
          }
        }, 1000);
      },

      // 登录操作 (🚨 逻辑不变，高亮逻辑已转移到 template)
      async handleLogin() {
        // 1. 检查输入是否完成（使用 canLogin）
        if (!this.canLogin) {
          uni.showToast({
            title: '请填写手机号和验证码',
            icon: 'none'
          });
          return;
        }

        // 2. 检查协议是否已勾选
        if (!this.isAgreementChecked) {
          // 协议未勾选，弹出确认弹窗
          const checkModal = await new Promise(resolve => {
            uni.showModal({
              title: '服务协议提示',
              // 提示语：点击确认即表示同意所有条款
              content: '点击“确认登录”，即表示您已阅读、理解并同意《隐私政策》、《用户协议》、《个人信息处理协议》和《跨境传输协议》等所有必选条款。',
              confirmText: '确认登录',
              cancelText: '取消',
              success: resolve
            });
          });

          if (checkModal.confirm) {
            // 用户点击确认，自动勾选所有三个协议
            this.agreement1Checked = true;
            this.agreement2Checked = true;
            this.agreement3Checked = true;

            // 执行登录
            this.executeLogin();
          }
          // 如果用户点击取消，则不执行任何操作
          return;
        }

        // 3. 协议已勾选，直接执行登录逻辑
        this.executeLogin();
      },

      // 统一的登录执行方法 (此处为 Demo)
      executeLogin() {
        console.log('执行真正的登录 API 调用...');
        uni.showToast({
          title: '登录成功 (Demo)',
          icon: 'success'
        });
        // 实际代码：调用您的登录接口...
      },

      // 清理计时器
      beforeDestroy() {
        if (this.timer) {
          clearInterval(this.timer);
        }
      }
    }
  }
</script>

<style lang="less" scoped>
  // 基础变量
  @primary-color: #1ed04b; // 绿色
  @danger-color: #ff0000; // 红色
  @active-login-color: #ff6b6b; // 登录按钮的发光/激活色
  @link-color: #3498db; // 链接蓝色

  .container {
    padding: 0 50rpx;
    min-height: 100vh;
    background-color: #ffffff;
  }

  // --- 输入区域样式 ---
  .input-area {
    margin-top: 60rpx; // 距离导航栏的距离
  }

  .input-row {
    display: flex;
    align-items: center;
    border-bottom: 2rpx solid #eeeeee;
    padding: 30rpx 0 20rpx;
    margin-bottom: 10rpx;
  }

  .region-number {
    font-size: 28rpx;
  }

  ::v-deep .left {
    margin-left: 10rpx;
    font-size: 28rpx;
  }

  .country-code-picker {
    display: flex;
    align-items: center;
    font-size: 32rpx;
    color: #333333;
    padding-right: 20rpx;

    .arrow-down {
      font-size: 24rpx;
      margin-left: 10rpx;
      color: #999;
    }
  }

  .input-field {
    flex: 1;
    height: 50rpx;
    line-height: 50rpx;
    font-size: 28rpx;
    color: #333333;
  }

  .code-input-row {
    .send-code-btn {
      font-size: 24rpx;
      color: @primary-color;
      padding: 0 10rpx;
      flex-shrink: 0; // 不被压缩

      &.disabled {
        color: #cccccc; // 禁用时颜色变灰
      }
    }
  }

  // --- 登录按钮样式 ---
  .login-btn {
    width: 100%;
    height: 90rpx;
    line-height: 90rpx;
    border-radius: unset;
    font-size: 28rpx;
    color: #ffffff;
    background-color: #cccccc; // 默认灰色 (不可点击状态)
    margin-top: 80rpx;
    transition: background-color 0.3s;

    // 确保登录按钮在所有条件满足时才激活 (只看输入状态)
    &.active {
      background-color: @active-login-color; // 发光/激活色
    }
  }

  // --- 协议区域样式 (与 Login.vue 保持一致) ---
  .agreement-section {
    margin-top: 60rpx;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  .tip-text {
    color: #ff6b6b; // 红色提示文字
    font-size: 28rpx;
    margin-bottom: 20rpx;
    line-height: 1.5;
    text-align: left;
    width: 100%;
  }

  .checkbox-item {
    display: flex;
    align-items: flex-start; // 复选框和文本顶部对齐
    margin-bottom: 30rpx; // 每个协议项的间距
    width: 100%;
    margin-left: 12rpx;

    ::v-deep uni-checkbox,
    checkbox {
      transform: scale(0.7);
      margin-right: 10rpx;
      flex-shrink: 0;

      // #ifdef MP-WEIXIN
      .wx-checkbox-input {
        width: 36rpx !important;
        height: 36rpx !important;
        border-radius: 50% !important;
        background-color: #ffffff !important;
        border: 2rpx solid #7c7c7c !important;
      }

      .wx-checkbox-input.wx-checkbox-input-checked {
        background-color: #ff6b6b !important;
        border-color: #ff6b6b !important;

        &::before {
          color: #ffffff !important;
        }
      }

      // #endif
    }

    .checkbox-label {
      flex: 1;
      font-size: 24rpx;
      color: #7c7c7c;
      line-height: 1.5;
      text-align: left;

      .required {
        margin-left: 16rpx;
        margin-right: 8rpx;
      }

      .link {
        color: @link-color; // 链接文本为蓝色
        cursor: pointer;
      }
    }

    ::v-deep .checkbox {
      width: 36rpx;
      margin-top: 7rpx;
    }
  }
</style>