<template>
  <view class="container">
    <NavBar :height="globalData.navBarHeight" />
    <view class="main-content-area" :style="{
      bottom: tabBarHeightPx + 'px',
      top: globalData.navBarHeight + 'px'
    }">
      <view class="user-info-card" @click="uptoChangeAvatar">

        <view class="avatar-group">
          <view class="user-avatar-placeholder">
            <template v-if="avatarUrl">
              <image :src="avatarUrl" mode="aspectFill" class="avatar-image"></image>
            </template>
            <template v-else>
              <view class="avatar-placeholder">
                <text class="iconfont icon-icontouxiang placeholder-icon"></text>
              </view>
            </template>
          </view>

          <view class="user-details">
            <text class="nickname">{{ nickname }}</text>
            <!-- <text class="secondary-info">{{ genderAndMbti }}</text> -->
          </view>
        </view>

        <text class="arrow-icon iconfont icon-jinru"></text>
      </view>

      <view class="feature-grid">
        <view class="feature-card" @click="uptoMy('password')">
          <text class="iconfont icon-mima card-icon lock-icon" style="font-size: 40rpx !important;">
          </text>
          <text>更改密码</text>
        </view>
        <view class="feature-card" @click="uptoMy('message')">
          <text class="iconfont icon-tongzhi card-icon bell-icon" style="font-size: 44rpx !important;">
          </text>
          <text>消息</text>
        </view>
        <view class="feature-card" @click="uptoMy('policy')">
          <text class="iconfont icon-wendang card-icon document-icon">

          </text>
          <text>隐私政策</text>
        </view>
        <view class="feature-card" @click="uptoMy('conditions')">
          <text class="iconfont icon-wendang card-icon document-icon">
          </text>
          <text>用户协议</text>
        </view>
      </view>

      <view class="action-buttons">
        <button @click="handleDel" class="delete-account-btn">删除账号</button>
        <button @click="handleLogOut" class="logout-btn">登出</button>
      </view>
    </view>
    <CustomTabBar :currentTab="currentTab" ref="customTabBar" />
  </view>
</template>

<script>
  import CustomTabBar from '../tabbar/CustomTabBar.vue'
  import NavBar from '../navbar/navBar.vue'
  import {
    delAccount
  } from '../../api/login.js'
  import {
    removeToken
  } from '../../utils/token.js'
  import {
    getUserInfo,
    removeUserInfo
  } from '../../utils/storage.js'
  // 在页面组件中引用混入
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import {
    checkLogin
  } from '../../utils/method.js'
  export default {
    mixins: [tabbarMixin],
    components: {
      CustomTabBar,
      NavBar
    },
    data() {
      return {
        currentTab: '/pages/index/SettingsComponent',
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        avatarUrl: '',
        tabBarHeightPx: 0,
        // 🌟 新增：用户信息字段
        nickname: '',
        genderDisplay: '',
        genderAndMbti: '',
        mbti: ''
      }
    },
    onLoad() {
      this.getInitLogoHeight() // 自适应导航栏logo高度
      this.getTabBarHeight()
      this.loadUserInfo();
    },
    onShow() {
      // 🌟 调用新的初始化方法
      this.loadUserInfo();
    },
    methods: {
      // 🌟 新增方法：加载用户信息并格式化显示
      loadUserInfo() {
        const userInfo = getUserInfo();

        // 1. 设置头像URL
        const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
          'https://api.dazipal.cn/dazipal';
        if (userInfo && userInfo.avatarPath) {
          let base_url = `${env}${userInfo.avatarPath}`;
          // 🚀 核心修改：添加一个时间戳或随机数作为查询参数，强制浏览器或小程序重新加载图片
          const noCacheUrl = `${base_url}?t=${Date.now()}`;
          this.avatarUrl = noCacheUrl;
          // console.log('新头像URL (带时间戳):', this.avatarUrl);
        } else {
          this.avatarUrl = '';
        }
        // 2. 设置基础信息
        this.nickname = userInfo.nickname || userInfo.username || '用户'; // 优先昵称，其次用户名
        this.mbti = userInfo.mbti || 'N/A'; // 默认值 N/A

        // 3. 格式化性别显示 (根据 /user/update 接口文档：1-男, 2-女, 0/null-其它)
        if (userInfo.gender === 1) {
          this.genderDisplay = '男';
        } else if (userInfo.gender === 2) {
          this.genderDisplay = '女';
        } else {
          this.genderDisplay = '其它';
        }

        // 组合显示：男.INFP
        this.genderAndMbti = `${this.genderDisplay}.${this.mbti}`;
      },
      uptoChangeAvatar() {
        checkLogin(() => {
          uni.navigateTo({
            url: '/pages/login/personalCenter'
          })
        });
      },
      uptoMy(type) {
        if (type === 'password') {
          checkLogin(() => {
            uni.navigateTo({
              url: '/pages/my/changePassword'
            })
          });
        } else if (type === 'message') {
          checkLogin(() => {
            uni.navigateTo({
              url: '/pages/my/messageNotice'
            })
          });
        } else if (type === 'policy') {
          uni.navigateTo({
            url: '/pages/my/privacyPolicy'
          })
        } else if (type === 'conditions') {
          uni.navigateTo({
            url: '/pages/my/useTerm'
          })
        }
      },
      handleLogOut() {
        checkLogin(() => {
          // 1. 清除本地存储信息
          removeToken()
          removeUserInfo()

          // 2. 给出退出成功的提示 (使用 uni-app 的 Toast)
          uni.showToast({
            title: '已退出登录',
            icon: 'success', // 显示成功的图标
            duration: 1500 // 持续时间 1.5 秒
          });

          // 3. 等待提示显示完毕（或短暂延迟），然后跳转到登录页
          // 使用 setTimeout 确保 toast 有时间展示
          setTimeout(() => {
            uni.reLaunch({
              url: '/pages/login/index'
            });
          }, 1500); // 延迟时间应与 uni.showToast 的 duration 保持一致或稍长
        });
      },
      handleDel() {
        checkLogin(() => {
          // 1. 调用 uni-app 的原生弹窗 API: uni.showModal
          uni.showModal({
            title: '温馨提示', // 弹窗标题
            content: '账号删除不可恢复，是否继续？', // 弹窗内容
            confirmText: '继续删除', // 确认按钮的文本
            cancelText: '取消', // 取消按钮的文本
            confirmColor: '#FF0000', // 确认按钮的颜色，建议使用红色突出危险操作

            // 2. 处理用户的点击结果
            success: (res) => {
              if (res.confirm) {
                // 用户点击了“继续删除”（确认）
                // console.log('用户点击了确认，准备执行账号删除逻辑...');
                uni.login({
                  provider: 'weixin',
                  success: async (res) => {
                    const code = res.code
                    await delAccount({
                      code
                    })
                    removeToken()
                    removeUserInfo()
                    uni.showToast({
                      title: '已删除账号',
                      icon: 'success', // 显示成功的图标
                      duration: 1300 // 持续时间 1.5 秒
                    });
                    setTimeout(() => {
                      uni.reLaunch({
                        url: '/pages/login/index'
                      })
                    }, 1300)
                  },
                  fail: () => {
                    uni.showToast({
                      title: '获取登录码失败',
                      icon: 'none'
                    })
                  }
                })
                // TODO: 在这里执行真正的账号删除 API 调用或跳转到删除流程页面
                // 例如: this.deleteAccountApi(); 

              } else if (res.cancel) {
                // 用户点击了“取消”
                console.log('用户点击了取消，操作终止。');
              }
            },
            fail: (err) => {
              // 弹窗调用失败（通常不会发生）
              console.error('调用弹窗失败:', err);
            }
          });
        });
      }
    }
  }
</script>

<style lang="less" scoped>
  // 假定主题色变量，如果你的全局变量未生效，请手动替换颜色值
  // 红色主题色示例：#ff6347 (番茄红)
  @color_primary_default: #ff6b6b;
  @color_primary_default_rgb: 255, 99, 71; // 对应主题色 RGB
  @light_bg: #f4f4f4; // 浅灰色背景
  @card_border_radius: 20rpx;

  .main-content-area {
    position: absolute;
    left: 0;
    right: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 60rpx 40rpx 40rpx;
    background-color: #f8fafc;
  }

  // 个人信息卡片样式
  .user-info-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 160rpx;
    border: 2rpx solid rgba(255, 107, 107, 0.1);
    padding: 20rpx 30rpx;
    margin-bottom: 50rpx;
    border-radius: @card_border_radius;
    // 渐变背景（图片上看不出，但按要求提供）
    background-image: -webkit-linear-gradient(left, rgba(244, 244, 244, 1), rgba(@color_primary_default_rgb, 0.1));
    background-image: linear-gradient(to right, rgba(244, 244, 244, 1), rgba(@color_primary_default_rgb, 0.1));
  }

  // 🌟 新增：头像和文字信息组合容器
  .avatar-group {
    display: flex;
    align-items: center;
  }

  .user-avatar-placeholder {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 120rpx;
    height: 120rpx;
    background-color: #efece8; // 灰色头像占位
    border-radius: 50%;
    overflow: hidden;
    position: relative;
    margin-right: 30rpx;
    /* 🌟 增加头像和文字的间距 */

    .avatar-image {
      width: 100%;
      height: 100%;
    }

    // ... placeholder-icon 保持不变 ...
  }

  // 🌟 新增：用户信息区样式
  .user-details {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .nickname {
    font-size: 32rpx;
    /* 昵称字体大一点 */
    color: #333;
    line-height: 1.2;
    margin-bottom: 8rpx;
  }

  .secondary-info {
    font-size: 26rpx;
    /* 次要信息字体小一点 */
    color: #000;
    /* 红色主题色 */
    line-height: 1.2;
  }

  .user-avatar-placeholder {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 120rpx;
    height: 120rpx;
    background-color: #efece8; // 灰色头像占位
    border-radius: 50%;
    overflow: hidden;
    // 假设是用户图标的样式
    position: relative;

    .avatar-image {
      width: 100%;
      height: 100%;
    }

    .placeholder-icon {
      font-size: 60rpx;
      color: #c6c3bd;
    }
  }

  .arrow-icon {
    font-size: 60rpx;
    color: #ff6b6b;
    line-height: 1;
  }

  // 功能网格布局
  .feature-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }

  // 单个功能卡片
  .feature-card {
    border: 2rpx solid rgba(255, 107, 107, 0.1);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 47.5%; // 保证一行两个，留出间距
    height: 250rpx;
    margin-bottom: 30rpx;
    border-radius: @card_border_radius;
    color: #333;
    font-size: 28rpx;
    // 渐变背景（图片上看不出，但按要求提供）
    background-image: -webkit-linear-gradient(left, rgba(244, 244, 244, 1), rgba(@color_primary_default_rgb, 0.1));
    background-image: linear-gradient(to right, rgba(244, 244, 244, 1), rgba(@color_primary_default_rgb, 0.1));

    // 卡片的渐变色背景（模拟图片上的红色渐变效果）
    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      border-radius: @card_border_radius;
      // 从透明到浅红的渐变
      background-image: linear-gradient(to top, rgba(@color_primary_default_rgb, 0.05), transparent);
      z-index: 1;
      pointer-events: none; // 确保不影响点击
    }

    // 确保内容在渐变层之上
    position: relative;
    z-index: 2;

    text {
      font-size: 28rpx;
      color: #000000;
    }
  }

  .card-icon {
    display: block;
    width: 60rpx;
    height: 60rpx;
    margin-bottom: 20rpx;
    background-repeat: no-repeat;
    background-size: contain;
    // 占位图标颜色（模拟红色系）
    background-color: #fff;
    border-radius: 50%;
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 36rpx !important;
    color: #ff6b6b !important;
  }

  // 底部操作按钮区域
  .action-buttons {
    display: flex;
    flex-direction: column;
    gap: 30rpx;
  }

  .delete-account-btn,
  .logout-btn {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    border-radius: 50rpx; // 圆角
    font-size: 28rpx;
    margin: 0; // 移除button自带的外边距
    text-align: center;
  }

  .delete-account-btn {
    color: @color_primary_default;
    background-color: #fff;
    border: 2rpx solid @color_primary_default;
  }

  .logout-btn {
    color: #fff;
    background-color: @color_primary_default;
    border: none;
  }
</style>