<template>
  <view class="container">
    <view class="banner-box">
      <!-- 🌟 情况1: 审核通过且有图片 - 正常显示图片 + 渐变遮罩 -->
      <template v-if="pushDetail.mediaSafeStatus === 1 && imageUrl">
        <image class="banner-img" :src="imageUrl" mode="aspectFill"></image>
        <view class="banner-overlay"></view>
      </template>

      <!-- 🌟 情况2: 审核不通过 - 显示占位图 + 违规提示 -->
      <template v-else-if="pushDetail.mediaSafeStatus === -1">
        <view class="banner-violation">
          <!-- 占位图标容器 -->
          <view class="icon-placeholder">
            <image class="banner-placeholder-img"
              src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg"
              mode="aspectFill">
            </image>
          </view>
          <!-- 违规提示遮罩 -->
          <view class="violation-overlay">
            <view class="violation-content-banner">
              <text class="violation-text-banner">违规图片</text>
            </view>
          </view>
        </view>
      </template>

      <!-- 🌟 情况3: 审核中或未审核 - 显示占位图 + 审核中提示 -->
      <template v-else-if="pushDetail.mediaSafeStatus === 0">
        <view class="banner-reviewing">
          <!-- 占位图标容器 -->
          <view class="icon-placeholder">
            <image class="banner-placeholder-img"
              src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg"
              mode="aspectFill">
            </image>
          </view>
          <!-- 审核中提示遮罩 -->
          <view class="reviewing-overlay" v-if="pushDetail.imagePath">
            <view class="reviewing-content-banner">
              <text class="reviewing-text-banner">图片审核中</text>
            </view>
          </view>
        </view>
      </template>

      <!-- 🌟 情况4: 真正无图片（后端没有返回 imagePath）- 显示默认占位图标 -->
      <view v-else class="icon-placeholder">
        <image
          src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg"
          mode="aspectFill" class="banner-placeholder-img">
        </image>
      </view>
    </view>

    <view class="nav-bar" :style="{ paddingTop: globalData.navBarHeight + 'px' }" @click="goBack">
      <view class="nav-left">
        <text class="iconfont icon-fanhui"></text>
      </view>
      <view class="nav-title">返回</view>
    </view>

    <view class="content-card">
      <view class="title">{{ pushDetail.pushTitle }}</view>

      <view class="user-row">
        <view class="user-avatar">
          <image v-if="avatarUrl" class="avatar-img" :src="avatarUrl" mode="aspectFill"></image>
          <view class="avatar-placeholder">
            <text class="iconfont icon-icontouxiang placeholder-icon"></text>
          </view>
        </view>
        <text class="user-name">
          {{ pushDetail.pushStatus === -1 ? '已注销用户' : (pushDetail.pushOwner || '未知用户') }} ({{ ownerGenderDisplay }})
        </text>
      </view>

      <view class="info-list">
        <view class="info-item">
          <text class="info-icon iconfont icon-rili"></text>
          <text class="info-text" style="margin-left: 4rpx;">{{ pushDetail.formattedDate }}</text>
        </view>
        <view class="info-item">
          <van-icon name="clock-o" class="icon" />
          <text class="info-text">{{ pushDetail.formattedTime }}</text>
        </view>
        <view class="info-item">
          <van-icon name="location-o" class="icon" />
          <text class="info-text">{{ pushDetail.pushArea }}</text>
        </view>
      </view>

      <view class="tag-list">
        <view v-for="(item, index) in tags" :key="index" class="tag">{{item}}</view>
      </view>

      <view class="description">
        {{ pushDetail.pushContent }}
      </view>
    </view>

    <view class="footer-spacer"></view>

    <view class="footer-bar">
      <template v-if="isMyPush || (isAdmin && pageType === 'banner')">
        <view class="btn btn-outline" @click="handleEdit">修改</view>
        <view class="btn btn-primary" @click="handleDelete">删除</view>
      </template>

      <template v-else>
        <view class="btn btn-outline" @click="handleMessage">私信</view>

        <view v-if="isAdmin" class="btn btn-primary" @click="handleDelete">删除</view>

        <view v-else class="btn btn-primary" @click="handleCollect">
          <view v-if="!pushDetail.bookmarked">收藏</view>
          <view v-else>
            <van-icon name="passed" custom-class="success" />
            <text>已收藏</text>
          </view>
        </view>
      </template>
    </view>

  </view>
</template>

<script>
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import {
    getPushDetail,
    addBookMark, // 确保已导入
    cancelBookMark, // 确保已导入
    delPush,
    delAdminpush
  } from '../../api/push.js'
  import {
    addChat,
    getChatList
  } from '../../api/chat'
  import {
    decodeInterests,
    formatPushDateTime
  } from '../../utils/method.js'
  import {
    getUserInfo
  } from '../../utils/storage.js'
  import {
    checkLogin
  } from '../../utils/method.js'
  export default {
    mixins: [tabbarMixin],
    data() {
      return {
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0,
          menuTop: 0,
          menuHeight: 0,
        },
        imageUrl: '',
        tags: [],
        avatarUrl: '',
        pushDetail: {
          id: null,
          bookmarked: false, // 确保初始状态有 bookmarked 字段
          // 其他字段...
        },
        isToggling: false, // 状态锁，防止重复点击
        statusBarHeight: 20,
        pushId: null,
        pageType: ''
      }
    },
    computed: {
      isAdmin() {
        const userInfo = getUserInfo();
        // 判断权限是否为 65535
        return userInfo && userInfo.privilege === 65535;
      },
      isMyPush() {
        const userInfo = getUserInfo();
        const ownerId = this.pushDetail.ownerId;
        return userInfo && ownerId && userInfo.id == ownerId;
      },
      ownerGenderDisplay() {
        const gender = this.pushDetail.pushOwnerGender;
        switch (gender) {
          case '1':
            return '男';
          case '2':
            return '女';
          case '0':
          default: // 包含 0 和其他所有未定义的值
            return '其他';
        }
      }
    },
    onLoad(res) {
      this.getInitLogoHeight()
      const sys = uni.getSystemInfoSync();
      if (res.pushId) this.pushId = res.pushId
      if (res.type) this.pageType = res.type
      if (sys.statusBarHeight) {
        this.statusBarHeight = sys.statusBarHeight;
      }
    },
    onShow() {
      setTimeout(() => {
        this.getPushDetail(this.pushId)
      }, 300)
    },
    methods: {
      async getPushDetail(id) {
        const {
          data
        } = await getPushDetail({
          id
        });

        // 1. 处理日期和时间
        const {
          date,
          time
        } = formatPushDateTime(data.pushTime);

        // 2. 拼接图片地址
        const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
          'https://api.dazipal.cn/dazipal';

        const timestamp = Date.now();

        // 🌟 新增：获取图片审核状态
        const mediaSafeStatus = data.mediaSafeStatus || 0;

        // 🌟 修改：只有审核通过 (mediaSafeStatus === 1) 才拼接完整路径
        if (data.imagePath && mediaSafeStatus === 1) {
          this.imageUrl = `${env}${data.imagePath}?v=${timestamp}`;
        } else {
          // 审核中或违规，不设置真实路径
          this.imageUrl = '';
        }

        if (data.pushOwnerAvatarPath) {
          this.avatarUrl = `${env}${data.pushOwnerAvatarPath}?v=${timestamp}`;
        } else {
          this.avatarUrl = '';
        }

        // 3. 处理标签
        this.tags = decodeInterests(data.interests);

        // 4. 更新详情数据，确保包含 mediaSafeStatus
        this.pushDetail = {
          ...data,
          id: data.id || id,
          bookmarked: data.bookmarked || false,
          mediaSafeStatus: mediaSafeStatus, // 🌟 新增：保存审核状态
          formattedDate: date,
          formattedTime: time
        };
      },
      goBack() {
        uni.navigateBack()
      },
      /**
       * 处理用户点击“私信”按钮的逻辑。
       * 核心功能：
       * 1. 检查登录和参数。
       * 2. 尝试查询是否存在当前用户和目标用户之间的已有对话（双向查询）。
       * 3. 如果不存在，则创建新的对话。
       * 4. 跳转到聊天页面。
       */
      async handleMessage() {
        checkLogin(async () => {
          // 假设 getUserInfo, getChatList, addChat 都是已经导入的方法
          const userInfo = getUserInfo();
          // this.pushDetail 应该在组件的 data 或父组件传递的 props 中包含
          const pushId = this.pushDetail.id;
          const targetUserId = this.pushDetail.ownerId; // 帖子发布者的ID，即对话的另一方

          // 1. 检查登录状态和参数
          if (!userInfo || !userInfo.id) {
            uni.showToast({
              title: '请先登录',
              icon: 'none'
            });
            return;
          }
          // 检查目标用户ID，避免自己私信给自己或参数缺失
          if (!pushId || !targetUserId || userInfo.id === targetUserId) {
            uni.showToast({
              title: '参数错误或不能私信自己',
              icon: 'none'
            });
            return;
          }

          const currentUserId = userInfo.id; // 当前用户ID

          uni.showLoading({
            title: '处理中...'
          });

          try {
            let chatId = null;
            let chatListResponse = null;

            // --- 2. 核心优化：查询现有对话（双向检查） ---

            // 尝试 1: 查询我作为发起方（caller）的对话
            chatListResponse = await getChatList({
              callerId: currentUserId,
              receiverId: targetUserId
            });

            if (chatListResponse.data && chatListResponse.data.length > 0) {
              // 找到对话
              chatId = chatListResponse.data[0].id;
            }

            // 如果尝试 1 没有找到，则尝试 2: 查询对方作为发起方（caller）的对话
            if (!chatId) {
              chatListResponse = await getChatList({
                callerId: targetUserId, // 交换 callerId 和 receiverId
                receiverId: currentUserId
              });

              if (chatListResponse.data && chatListResponse.data.length > 0) {
                // 找到对话
                chatId = chatListResponse.data[0].id;
              }
            }

            // --- 2. 查询结束 ---


            if (chatId) {
              // 2a. 存在对话：直接使用找到的 chatId
              // uni.showToast({ title: '已找到现有对话', icon: 'none' }); // 调试用
            } else {
              // 2b. 不存在对话：创建新对话 (以当前用户作为发起方)

              const addChatResponse = await addChat({
                callerId: currentUserId,
                receiverId: targetUserId,
                pushId: pushId
              });

              if (addChatResponse && addChatResponse.data) {
                chatId = addChatResponse.data.id;
              } else {
                throw new Error(addChatResponse.msg || '对话创建失败');
              }
            }

            uni.hideLoading();

            // 3. 跳转到聊天页面
            if (chatId) {
              uni.navigateTo({
                // 跳转到聊天页，将 chatId 作为参数传递
                url: `/pages/chat/index?id=${chatId}`
              });
            } else {
              // 理论上只有创建失败才会走到这里
              uni.showToast({
                title: '无法获取对话ID，请重试',
                icon: 'none'
              });
            }
          } catch (error) {
            uni.hideLoading();
            console.error('处理对话失败:', error);

            // 4. 失败处理
            uni.showToast({
              title: '操作失败：' + (error.message || '网络或服务器错误'),
              icon: 'none'
            });
          }
        })
      },
      // 🌟 收藏/取消收藏的核心逻辑
      async handleCollect() {
        checkLogin(async () => {
          const pushId = this.pushDetail.id;
          const isCollected = this.pushDetail.bookmarked; // 当前收藏状态

          // 检查 ID 和状态锁
          if (!pushId || this.isToggling) {
            if (this.isToggling) {
              uni.showToast({
                title: '操作进行中，请勿重复点击',
                icon: 'none'
              });
            }
            return;
          }

          // 确定本次操作的目标（收藏或取消）和提示语
          const isAdding = !isCollected;
          const successTitle = isAdding ? '收藏成功' : '已取消收藏';
          const failTitle = isAdding ? '收藏失败，请重试' : '取消失败，请重试';

          // 1. 锁住操作和乐观更新 UI
          this.isToggling = true;
          // 使用 $set 确保 pushDetail 属性的响应式更新
          this.$set(this.pushDetail, 'bookmarked', isAdding);

          try {
            // 2. 调用对应的接口
            if (isAdding) {
              await addBookMark({
                pushId: pushId
              });
            } else {
              await cancelBookMark({
                pushId: pushId
              });
            }

            // 3. 接口成功，显示成功提示
            uni.showToast({
              title: successTitle,
              icon: 'success',
              duration: 1500
            });

          } catch (error) {
            console.error('收藏操作失败', error);
            uni.showToast({
              title: failTitle,
              icon: 'none',
              duration: 2000
            });

            // 4. 接口失败，回滚本地状态
            this.$set(this.pushDetail, 'bookmarked', isCollected); // 恢复到操作前的状态
          } finally {
            // 5. 清除状态锁
            this.isToggling = false;
          }
        })
      },
      // 🌟 新增：处理修改操作
      handleEdit() {
        // TODO: 导航到编辑页面，并带上 pushDetail.id
        uni.navigateTo({
          url: `/pages/index/addComponent?pushId=${this.pushDetail.id}`
        });
      },
      // 🌟 修改后的删除逻辑
      async handleDelete() {
        uni.showModal({
          title: '提示',
          content: '确定要删除该内容吗？删除后将无法恢复。',
          success: async (res) => {
            if (res.confirm) {
              uni.showLoading({
                title: '处理中...'
              });
              try {
                if (this.isAdmin && this.pageType === 'banner') {
                  // 1. 管理员删 Banner
                  await delAdminpush({
                    id: this.pushDetail.id
                  });
                } else if (this.isAdmin && this.pageType !== 'banner') {
                  // 2. 管理员删普通帖 (如果管理员删普通帖有专门接口请替换，通常也是 delAdminpush)
                  await delAdminpush({
                    id: this.pushDetail.id
                  });
                } else {
                  // 3. 用户删自己的帖子
                  await delPush({
                    id: this.pushDetail.id
                  });
                }

                uni.hideLoading();
                uni.setStorageSync('needsRefresh', true);
                uni.showToast({
                  title: '已成功删除',
                  icon: 'success'
                });

                // 延迟返回，确保 Toast 能被看到
                setTimeout(() => uni.navigateBack(), 1200);

              } catch (error) {
                uni.hideLoading();
                uni.showToast({
                  title: error.message || '删除失败',
                  icon: 'none'
                });
              }
            }
          }
        });
      },
    }
  }
</script>

<style lang="less" scoped>
  /* 变量定义 */
  @primary-color: #ff6b6b;
  /* 按钮红 */
  @text-main: #333333;
  @text-sub: #666666;
  @bg-gray: #f9f9f9;

  .container {
    background-color: #ffffff;
    min-height: 100vh;
    position: relative;
  }

  .banner-box {
    width: 100%;
    height: 800rpx;
    background-color: #fff2f0;
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;

    // 🌟 正常显示的图片
    .banner-img {
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
      object-fit: cover;
    }

    // 🌟 占位图标的容器样式（用于无图片、审核中、违规三种情况）
    .icon-placeholder {
      width: 300rpx;
      height: 300rpx;
      position: relative;
      z-index: 5;

      .banner-placeholder-img {
        width: 100%;
        height: 100%;
        opacity: 0.3;
      }
    }

    // 🌟 审核中状态的容器
    .banner-reviewing {
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: rgba(0, 0, 0, 0.05);

      .reviewing-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: rgba(0, 0, 0, 0.3);
        z-index: 6;

        .reviewing-content-banner {
          text-align: center;
          padding: 30rpx;

          .reviewing-text-banner {
            color: #fff;
            font-size: 36rpx;
            font-weight: bold;
            padding: 20rpx 40rpx;
            background-color: rgba(0, 0, 0, 0.6);
            border-radius: 12rpx;
          }
        }
      }
    }

    // 🌟 违规图片状态的容器
    .banner-violation {
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: rgba(255, 0, 0, 0.05);

      .violation-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: rgba(255, 0, 0, 0.1);
        z-index: 6;

        .violation-content-banner {
          text-align: center;
          padding: 30rpx;

          .warning-icon-wrapper {
            margin-bottom: 20rpx;

            .warning-icon-css {
              font-size: 80rpx;
            }
          }

          .violation-text-banner {
            color: #ff4444;
            font-size: 36rpx;
            font-weight: bold;
            padding: 20rpx 40rpx;
            background-color: rgba(255, 255, 255, 0.95);
            border-radius: 12rpx;
            border: 3rpx solid #ff4444;
          }
        }
      }
    }

    // 占位图标的样式（保留原有的，用于真正无图片的情况）
    .iconfont.icon-kongkongruye {
      font-size: 200rpx;
      color: #ffffff;
      text-shadow: 0 0 10rpx rgba(0, 0, 0, 0.1);
    }

    // 底部渐变遮罩（只在正常显示图片时使用）
    .banner-overlay {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 100rpx;
      background: linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.1));
      z-index: 8;
    }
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
    box-sizing: border-box;
    color: #000;

    .nav-bar {
      /* 确保导航栏在图片之上 */
      z-index: 100;
      display: flex;
      align-items: center;
      padding-left: 30rpx;
    }

    .nav-left .icon-fanhui,
    .nav-title {
      color: #ffffff;
      /* 字体颜色为白 */
      font-weight: bold;

      /* 核心：文字黑边效果 (上下左右四个方向加 1-2px 的黑色阴影) */
      text-shadow:
        -1px -1px 0 #000,
        1px -1px 0 #000,
        -1px 1px 0 #000,
        1px 1px 0 #000,
        0px 0px 4px rgba(0, 0, 0, 0.5);
      /* 额外增加一点外发光，让文字更清晰 */
    }

    .nav-title {
      font-size: 32rpx;
      margin-left: 10rpx;
    }
  }

  /* 内容卡片核心样式 */
  .content-card {
    position: relative;
    width: 100%;
    background-color: #f8fafc;
    margin-top: -50rpx; // 负边距实现覆盖效果
    padding: 40rpx;
    box-sizing: border-box;
    z-index: 10; // 确保覆盖在图片之上

    .title {
      font-size: 48rpx;
      font-weight: bold;
      color: #000;
      margin-bottom: 30rpx;
      /* 🌟 实现单行省略号的关键样式 */
      overflow: hidden;
      /* 隐藏溢出的内容 */
      white-space: nowrap;
      /* 强制文本不换行 */
      text-overflow: ellipsis;
      /* 当文本溢出时显示省略号 */
    }

    /* 用户行 */
    .user-row {
      display: flex;
      align-items: center;
      background-color: #fff;
      border: 2rpx solid rgba(255, 107, 107, 0.1); // 图片看起来有个浅边框或者卡片感，这里模拟一下
      border-radius: 16rpx;
      padding: 16rpx;
      margin-bottom: 40rpx;
      // 如果图片是纯灰底，可以用这个:
      background-color: #fff;
      box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.02);

      .user-avatar {

        width: 80rpx;
        height: 80rpx;
        background-color: #efece8; // 灰色占位
        border-radius: 50%;
        overflow: hidden;
        margin-right: 20rpx;

        .avatar-img {
          width: 100%;
          height: 100%;
        }

        .avatar-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          color: #c6c3bd;
        }
      }

      .user-name {
        font-size: 24rpx;
        color: #333;
      }
    }

    /* 信息列表 (时间/地点) */
    .info-list {
      margin-bottom: 40rpx;

      .info-item {
        display: flex;
        align-items: center;
        margin-bottom: 24rpx;
        font-size: 30rpx;
        color: @text-sub;

        .info-icon {
          text-align: center;
          font-size: 48rpx;
          // 实际项目中建议用 iconfont 或 image
        }

        .icon {
          font-size: 36rpx;
          margin-left: 4rpx;
        }

        .info-text {
          margin-left: 12rpx;
          font-size: 28rpx;
          color: #666;
        }
      }
    }

    /* 标签 */
    .tag-list {
      display: flex;
      flex-wrap: wrap;
      margin-bottom: 40rpx;

      .tag {
        background-color: #fff2f0; // 浅粉色背景
        color: #666; // 灰粉色文字
        font-size: 24rpx;
        padding: 12rpx 20rpx;
        border-radius: 30rpx;
        margin-right: 10rpx;
      }
    }

    /* 描述 */
    .description {
      /* 核心：允许在单词内换行，防止长数字或英文撑破容器 */
      word-wrap: break-word;
      word-break: break-all;

      /* 可选：保留后台返回文本中的原始换行符（如回车键效果） */
      white-space: pre-wrap;

      /* 其他样式调整 */
      font-size: 28rpx;
      color: #333;
      line-height: 1.6;
      padding: 20rpx 0;
    }
  }

  .footer-bar {
    width: 100%;
    background-color: #f8fafc;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 40rpx 100rpx 40rpx; // 底部留出安全距离
    box-sizing: border-box;
    z-index: 99;

    .btn {
      height: 96rpx;
      border-radius: 60rpx; // 全圆角
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28rpx;
      width: 48%; // 两个按钮各占一半不到
      box-sizing: border-box;

      &:active {
        opacity: 0.9;
      }
    }

    .btn-outline {
      background-color: #fff;
      border: 1px solid @primary-color;
      color: @primary-color;
    }

    .btn-primary {
      background-color: @primary-color;
      color: #fff;
      border: 1px solid @primary-color;
      // 稍微加一点阴影
      box-shadow: 0 6rpx 16rpx rgba(255, 107, 107, 0.3);
    }

    ::v-deep .success {
      margin-right: 5rpx;
      font-size: 30rpx
    }
  }
</style>