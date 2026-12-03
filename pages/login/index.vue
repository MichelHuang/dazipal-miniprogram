<template>
  <view class="container">
    <AgreementModal :visible.sync="modalVisible" :type="currentModalType"
      :parentChecked="currentModalType === 'privacy' ? agreement1Checked : agreement3Checked"
      @confirm-agreement="handleAgreementConfirmed" />

    <view class="custom-navbar" :style="{
      top: globalData.menuTop + 'px'
    }">
      <view class="nav-left">
        <text class="iconfont icon-fanhui back" @click="goBack"></text>
      </view>
      <view class="nav-title"></view>
      <view class="nav-right"></view>
    </view>

    <view class="logo" :style="{ 'margin-top': logoMarginTopStyle }">
      <image src="/static/logo.png" class="klook-logo"></image>
    </view>

    <view class="login">
      <button open-type="getPhoneNumber" @getphonenumber="handleWechatLogin" class="btn quick-login-btn">
        手机号快捷登录
      </button>

<!--      <view class="phone-code-login" @click="uptoSms">
        手机验证码登录
      </view> -->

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

  </view>
</template>

<script>
  // 导入 AgreementModal 组件
  import AgreementModal from '../../pages/my/AgreementModal.vue';

  import {
    login,
    userRegister,
    rebindUser
  } from '@/api/login.js'
  import {
    setToken,
    getToken
  } from '../../utils/token'
  import {
    setUserInfo
  } from '../../utils/storage';
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';

  export default {
    components: {
      AgreementModal
    },
    mixins: [tabbarMixin],
    data() {
      return {
        agreement1Checked: false, // 协议 1: 协议和政策
        agreement2Checked: false, // 协议 2: 个人信息处理
        agreement3Checked: false, // 协议 3: 跨境传输

        // 弹窗状态
        modalVisible: false,
        currentModalType: 'privacy', // 'privacy' 或 'terms'

        // 可以在这里存放微信登录 code
        wechatCode: '',
        globalData: {
          navBarHeight: 0,
          menuRight: 0,
          menuTop: 0,
          menuHeight: 0,
        },
        // 🚀 新增状态：标记是否因为 409 冲突需要用户重新点击按钮进行二次授权
        needsReauth: false
      }
    },
    computed: {
      // 🌟 辅助计算属性：判断协议是否都选中
      isAgreementChecked() {
        return this.agreement1Checked && this.agreement2Checked && this.agreement3Checked;
      },
      // 💥 关键：计算 logo 的动态 margin-top 样式字符串
      logoMarginTopStyle() {
        // 格式：'calc(200rpx + 20px)'
        return `calc(200rpx + ${this.globalData.menuTop}px)`;
      }
    },
    onLoad() {
      this.getInitLogoHeight() // 自适应导航栏logo高度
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

      // 💥 新增返回方法
      goBack() {
        // 检查历史堆栈，如果有上一页，则返回
        if (getCurrentPages().length > 1) {
          uni.navigateBack();
        } else {
          // 如果没有上一页（例如分享进入），则返回首页
          uni.switchTab({
            url: '/pages/index/HomeComponent' // 假设您的首页路径
          });
        }
      },

      // 🌟 新增：获取微信临时登录凭证 code
      async getWechatLoginCode() {
        return new Promise((resolve, reject) => {
          uni.login({
            success: (res) => {
              resolve(res.code);
            },
            fail: reject
          });
        });
      },

      // 🌟 核心：处理微信手机号一键登录
      async handleWechatLogin(e) {
        // 如果是第二次点击，直接跳转到处理二次授权的函数
        if (this.needsReauth) {
          return this.handleReauthLogin(e);
        }

        const initialMobileCode = e.detail.code;
        if (e.detail.errMsg === 'getPhoneNumber:fail user deny' || !initialMobileCode) {
          uni.showToast({
            title: '已拒绝授权或未获取到手机授权码',
            icon: 'none'
          });
          return;
        }

        // 1. 检查协议勾选状态 (新逻辑：未勾选则弹窗确认)
        if (!this.isAgreementChecked) {
          const checkModal = await new Promise(resolve => {
            uni.showModal({
              title: '服务协议提示',
              // 关键提示语：点击确认即表示同意所有条款
              content: '点击“确认登录”，即表示您已阅读、理解并同意《隐私政策》、《用户协议》、《个人信息处理协议》和《跨境传输协议》等所有必选条款。',
              confirmText: '确认登录',
              cancelText: '取消',
              success: resolve
            });
          });

          if (checkModal.confirm) {
            // 用户点击确认，自动勾选所有协议
            this.agreement1Checked = true;
            this.agreement2Checked = true;
            this.agreement3Checked = true;
            // 协议勾选状态已更新，继续执行登录流程
          } else {
            // 用户取消，中断登录
            return;
          }
        }

        uni.showLoading({
          title: '登录中...'
        });

        // 3. 封装注册流程
        const executeRegister = async (mobileCode) => {
          // 每次都需要获取新的 wechatCode (wx.login 的 code)
          const wechatCode = await this.getWechatLoginCode();
          const loginParams = {
            unionid: wechatCode,
            code: mobileCode
          };
          // 假设 userRegister 是包含登录/注册/绑定逻辑的接口
          return await userRegister(loginParams);
        };

        try {
          // --- 第一次尝试注册/登录 ---
          let response = await executeRegister(initialMobileCode);

          // 4. 检查 409 错误：需要二次授权（与原逻辑保持一致）
          if (response && response.code === 409) {
            uni.hideLoading();
            this.needsReauth = true; // 标记需要二次授权

            const reauthModal = await new Promise(resolve => {
              uni.showModal({
                title: '账号冲突提示',
                content: '当前手机号已注册。如需重新绑定请点击确认后再次登录',
                confirmText: '确认',
                cancelText: '取消',
                success: resolve
              });
            });

            if (reauthModal.confirm) {
              // 提示用户再次点击按钮
              uni.showToast({
                title: '请再次点击一键登录按钮',
                icon: 'none'
              });
              return;
            } else {
              this.needsReauth = false; // 用户取消，重置状态
              return;
            }
          }

          uni.hideLoading();

          // 5. 检查 400 错误并跳转
          if (response && response.code === 400) {
            uni.showToast({
              title: response.msg || '操作异常，返回首页',
              icon: 'none'
            });
            setTimeout(() => {
              uni.switchTab({
                url: '/pages/index/HomeComponent'
              });
            }, 1200);
            return;
          }

          // 6. 成功处理
          if (response && response.data && response.data.token) {
            setToken(response.data.token);
            setUserInfo(response.data);
            uni.showToast({
              title: '登录成功',
              icon: 'success'
            });
            setTimeout(() => {
              uni.navigateTo({
                url: '/pages/login/personalCenter?type=register'
              });
            }, 1200);
          } else {
            throw new Error(response.msg || '登录失败，未获取到Token或用户信息');
          }

        } catch (error) {
          uni.hideLoading();
          console.error('微信登录失败:', error);
          uni.showToast({
            title: error.message || '登录失败，请重试',
            icon: 'none'
          });
        }
      },

      // 🚀 优化后的方法：处理用户第二次点击登录按钮的逻辑 (解绑 + 登录)
      async handleReauthLogin(e) {
        const newMobileCode = e.detail.code;

        if (!newMobileCode) {
          uni.showToast({
            title: '未获取到新的手机授权码',
            icon: 'none'
          });
          return;
        }

        // 🚨 检查协议勾选状态（二次授权时也应执行协议确认流程）
        if (!this.isAgreementChecked) {
          const checkModal = await new Promise(resolve => {
            uni.showModal({
              title: '服务协议提示',
              content: '点击“确认”，即表示您已阅读、理解并同意所有必选条款，并进行绑定更新。',
              confirmText: '确认',
              cancelText: '取消',
              success: resolve
            });
          });

          if (checkModal.confirm) {
            this.agreement1Checked = true;
            this.agreement2Checked = true;
            this.agreement3Checked = true;
          } else {
            return;
          }
        }


        uni.showLoading({
          title: '绑定更新中...'
        });

        try {
          // 1. 获取新的 wx.login code
          let wechatCode = await this.getWechatLoginCode();

          // 2. 调用 rebind 接口进行解绑（这个接口现在被视为 "解绑并登录" 接口）
          const rebindRes = await rebindUser({
            unionid: wechatCode, // 新的 wx.login code
            code: newMobileCode // 新的手机号授权 code
          });

          if (rebindRes && rebindRes.code === 200) {

            // 3. 【关键优化】：直接使用 rebindUser 的返回数据进行登录状态设置
            if (rebindRes.data && rebindRes.data.token) {
              // rebind 接口成功返回了 token，说明它完成了登录！
              setToken(rebindRes.data.token);
              setUserInfo(rebindRes.data); // 假设 rebindRes.data 包含用户信息

              uni.hideLoading();

              uni.showToast({
                title: '绑定更新成功',
                icon: 'success'
              });

              // 重置状态
              this.needsReauth = false;

              // 跳转逻辑
              setTimeout(() => {
                uni.switchTab({
                  url: '/pages/index/HomeComponent'
                });
              }, 1200);

            } else {
              // rebind 成功但没有返回 token/用户信息，可能是接口定义不一致
              uni.hideLoading();
              throw new Error('解绑成功但未获取到登录信息');
            }

          } else {
            // rebind 接口调用失败
            uni.hideLoading();
            throw new Error(rebindRes.msg || '解绑失败');
          }

        } catch (error) {
          uni.hideLoading();
          console.error('重新授权失败:', error);
          uni.showToast({
            title: error.message || '绑定更新失败，请重试',
            icon: 'none'
          });
        }
      },

      uptoSms() {
        uni.navigateTo({
          url: '/pages/login/smsPage'
        })
      },

      // 切换协议勾选状态
      toggleAgreement(num) {
        if (num === 1) {
          this.agreement1Checked = !this.agreement1Checked;
        } else if (num === 2) {
          this.agreement2Checked = !this.agreement2Checked;
        } else if (num === 3) {
          this.agreement3Checked = !this.agreement3Checked;
        }
      }
    }
  }
</script>

<style lang="scss" scoped>
  /* 💥 自定义导航栏样式 */
  .custom-navbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    background-color: #ffffff;
    color: #333;
    position: fixed;
    /* 固定在顶部 */
    top: 0;
    left: 0;
    z-index: 1000;
    box-sizing: content-box;
    /* 确保 padding-top 不影响高度 */
  }

  .nav-left,
  .nav-right {
    width: 150rpx;
    /* 设定左右区域宽度，用于辅助居中 */
    height: 100%;
    display: flex;
    align-items: center;
  }

  .nav-left {
    padding-left: 30rpx;
    font-size: 40rpx;

    .icon-back {
      // 让图标可以点击
      cursor: pointer;
    }
    .back {
      font-size: 50rpx;
      font-weight: bold;
    }
    /* 图标大小 */
  }

  .nav-title {
    flex: 1;
    text-align: center;
    font-size: 36rpx;
    font-weight: bold;
  }


  .container {
    padding-left: 50rpx;
    padding-right: 50rpx;
    display: flex;
    flex-direction: column;
    align-items: center; // 整体内容居中
    // padding: 0 50rpx; // 左右内边距
    min-height: 100vh; // 确保容器高度占满视口
    background-color: #ffffff; // 背景色
  }

  .logo {
    margin-top: 200rpx; // 距离顶部的距离，根据实际情况调整
    margin-bottom: 100rpx; // Logo和登录方式区域的间距

    .klook-logo {
      width: 436rpx;
      height: 62rpx;
    }
  }

  .login {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center; // 内部元素居中对齐
  }

  .btn {
    width: 100%;
    height: 100rpx;
    line-height: 100rpx;
    border-radius: 60rpx; // 圆角
    font-size: 28rpx;
    text-align: center;
    margin-bottom: 40rpx; // 按钮间距
    box-sizing: border-box; // 边框盒模型
  }

  .quick-login-btn {
    background-color: #03c161; // 绿色背景
    color: #ffffff; // 白色字体
    border: none;
  }

  .phone-code-login {
    color: #4873fe; // 灰色字体
    font-size: 24rpx;
    margin-bottom: 50rpx; // 手机验证码登录和协议区域的间距
  }

  .agreement-section {
    width: 100%;
    display: flex;
    flex-direction: column;
    // align-items: flex-start; // 文本左对齐
  }

  .tip-text {
    color: #ff6b6b; // 红色提示文字
    font-size: 28rpx;
    margin-bottom: 30rpx;
    line-height: 1.5;
    text-align: left; // 确保文本左对齐
    width: 100%; // 占满宽度
  }

  .checkbox-item {
    display: flex;
    align-items: flex-start; // 复选框和文本顶部对齐
    margin-bottom: 30rpx; // 每个协议项的间距
    width: 100%;
    margin-left: 12rpx;

    // 微信小程序中 checkbox 的默认样式很难直接修改，通常会用自定义图标覆盖
    // 这里先使用默认样式，如果需要完全自定义，需要使用伪元素或者 image 替换
    ::v-deep uni-checkbox,
    checkbox {
      transform: scale(0.7); // 缩小复选框大小，使其不那么大
      margin-right: 10rpx; // 复选框和文本的间距
      flex-shrink: 0; // 防止复选框被压缩

      // #ifdef MP-WEIXIN
      // 微信小程序下checkbox的样式调整
      .wx-checkbox-input {
        width: 36rpx !important; // 调整checkbox大小
        height: 36rpx !important;
        border-radius: 50% !important; // 圆形
        background-color: #ffffff !important;
        border: 2rpx solid #7c7c7c !important;
      }

      // 选中时的样式
      .wx-checkbox-input.wx-checkbox-input-checked {
        background-color: #ff6b6b !important; // <-- 选中时的背景色（activeBackgroundColor）
        border-color: #ff6b6b !important; // <-- 选中时的边框颜色（activeBorderColor）

        // 也可以修改内部的对勾颜色，通常是白色
        &::before {
          // 这里可以调整对勾的颜色和形状
          color: #ffffff !important;
        }
      }

      // #endif
    }

    .checkbox-label {
      flex: 1; // 文本内容占据剩余空间
      font-size: 24rpx;
      color: #7c7c7c;
      line-height: 1.5; // 行高
      text-align: left;

      .required {
        margin-left: 16rpx;
        margin-right: 8rpx; // 和后续内容的间距
      }

      .link {
        color: #3498db; // 链接文本为蓝色
        text-decoration: underline; // 无下划线，如果需要可以加上
        cursor: pointer; // 启用点击手势
      }
    }

    ::v-deep .checkbox {
      width: 36rpx;
      margin-top: 7rpx;
    }
  }
</style>