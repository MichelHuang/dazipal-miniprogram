<template>
  <view class="container">
    <NavBar :height="globalData.navBarHeight" />
    <view class="main-content-area" :style="{
      bottom: tabBarHeightPx + 'px',
      top: globalData.navBarHeight + 'px'
    }">
      <view class="msg-header">
        <view class="left-title">
          消息
        </view>
        <!--      <view class="right-title">
        <i class="iconfont icon-tongzhi notice"></i>
      </view> -->
      </view>
      <view class="msg-content">
        <view class="has-msg-wrapper" v-for="(item, index) in chatList" :key="item.id">
          <view class="has-msg" @click="uptoChat(item)">
            <view class="avatar">
              <template v-if="item.avatarUrl">
                <image :src="item.avatarUrl" mode="aspectFill" class="avatar-image"></image>
              </template>
              <template v-else>
                <view class="avatar-placeholder">
                  <text class="iconfont icon-icontouxiang placeholder-icon"></text>
                </view>
              </template>
            </view>
            <view class="user-info">
              <view class="user-title">{{item.opponentName}}</view>
              <view class="user-content">{{ item.lastMessage }}</view>
            </view>
          
            <view class="badge" v-if="item.unreadCount > 0">
              {{ item.unreadCount > 99 ? '99+' : item.unreadCount }}
            </view>
          </view>
<!--          <van-swipe-cell id="swipe-cell" async-close :right-width="65">
            <view class="has-msg" @click="uptoChat(item)">
              <view class="avatar">
                <template v-if="item.avatarUrl">
                  <image :src="item.avatarUrl" mode="aspectFill" class="avatar-image"></image>
                </template>
                <template v-else>
                  <view class="avatar-placeholder">
                    <text class="iconfont icon-icontouxiang placeholder-icon"></text>
                  </view>
                </template>
              </view>
              <view class="user-info">
                <view class="user-title">{{item.opponentName}}</view>
                <view class="user-content">{{ item.lastMessage }}</view>
              </view>

              <view class="badge" v-if="item.unreadCount > 0">
                {{ item.unreadCount > 99 ? '99+' : item.unreadCount }}
              </view>
            </view>

            <view slot="right" class="van-swipe-cell__right" @click="onDeleteChat(item)">删除</view>
          </van-swipe-cell> -->
        </view>

        <view class="empty-state-card" v-if="chatList.length === 0">
          <image class="empty-icon"
            src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1762226613999x927485271090351200/time-management.svg"
            mode="aspectFit"></image>
          <text class="empty-text">你还没有消息</text>
        </view>
      </view>
    </view>

    <CustomTabBar :currentTab="currentTab" ref="customTabBar" />
  </view>
</template>

<script>
  import CustomTabBar from '../tabbar/CustomTabBar.vue'
  import NavBar from '../navbar/navBar.vue'
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import {
    getChatList,
    delChat
  } from '../../api/chat'
  import {
    getUserInfo
  } from '../../utils/storage'
  import {
    getToken
  } from '../../utils/token'
  export default {
    mixins: [tabbarMixin],
    components: {
      CustomTabBar,
      NavBar
    },
    data() {
      return {
        currentTab: '/pages/index/ChatComponent',
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        chatList: [],
        pollingTimer: null, // 1. 新增定时器变量
        tabBarHeightPx: 0,
        avatarUrl: ''
      }
    },
    onLoad() {
      this.getInitLogoHeight() // 自适应导航栏logo高度
    },
    onShow() {
      // 2. 页面显示时：先立即获取一次，再开启轮询
      this.getChatList();
      this.startPolling();
    },
    onHide() {
      // 3. 页面隐藏时：必须停止轮询，否则后台会一直请求
      this.stopPolling();
    },

    onUnload() {
      // 4. 页面卸载时：保险起见再停止一次
      this.stopPolling();
    },
    // 在组件渲染完毕后执行
    onReady() {
      this.$nextTick(() => {
        this.getTabBarHeight()
      })
    },
    methods: {
      // 触发删除动作
      onDeleteChat(item) {
        uni.showModal({
          title: '提示',
          content: `确定要删除与“${item.opponentName}”的对话及聊天记录吗？`,
          confirmColor: '#ee0a24', // Vant 主题红色
          success: (res) => {
            if (res.confirm) {
              this.executeDelete(item.id);
            }
          }
        });
      },
      // --- 轮询逻辑封装 ---
      startPolling() {
        // 开启前先清除老的，防止重复
        this.stopPolling();
        this.pollingTimer = setInterval(() => {
          // console.log('正在获取最新消息列表...');
          this.getChatList();
        }, 4500);
      },

      stopPolling() {
        if (this.pollingTimer) {
          clearInterval(this.pollingTimer);
          this.pollingTimer = null;
        }
      },
      // 执行最终删除逻辑
      async executeDelete(chatId) {
        // 1. 找到该条数据，记录原始索引以便回滚，并开启 loading 状态
        const index = this.chatList.findIndex(item => item.id === chatId);
        if (index === -1) return;

        // 记录备份，防止接口失败
        const backupItem = this.chatList[index];

        // 2. 严谨处理：不直接删除，而是标记状态（或使用 Loading）
        uni.showLoading({
          title: '正在删除...',
          mask: true
        });

        try {
          // 3. 调用真实接口
          // 注意：根据之前的习惯，这里假设接口名为 delChat 并导出
          const res = await delChat({
            id: chatId
          });
          if (res.code === 405) {
            uni.showToast({
               title: '无法删除该对话',
               icon: 'error'
            })
            return
          }
          // 4. 接口成功：从本地列表中移除
          this.chatList.splice(index, 1);

          uni.hideLoading();
          uni.showToast({
            title: '删除成功',
            icon: 'success'
          });
        } catch (e) {
          // 5. 接口失败：关闭 Loading，弹出错误提示
          uni.hideLoading();
        
          // 此时数据依然在列表中，不需要做任何恢复动作，
          // 只需要告诉用户失败了即可
          uni.showModal({
            title: '删除失败',
            content: '网络似乎出了点问题，请稍后重试',
            showCancel: false
          });
          console.error('删除对话失败:', e);
        }
      },
      async getChatList() {
        try {
          const userInfo = getUserInfo();
          const currentUserId = userInfo.id;

          if (!currentUserId) {
            // 确保用户已登录
            // console.warn("用户ID未找到，无法获取聊天列表。");
            return;
          }

          // 假设 getChatList 接口返回的是所有相关的聊天列表数据
          // 如果接口只返回当前用户的聊天，则无需在客户端进行过滤。
          // 根据您提供的聊天记录截图 (image_a65764.png, image_007f99.png)，
          // 接口返回的数据项包含 callerId, receiverId, caller, receiver。
          const {
            data
          } = await getChatList();

          // 🌟 1. 优化数据处理：只处理与当前用户有关的对话
          // 假设接口返回的就是当前用户参与的，我们只做映射和增强
          const processedChatList = data
            // 过滤掉不相关或不完整的会话（虽然通常后端会处理）
            .filter(item =>
              (item.callerId === currentUserId || item.receiverId === currentUserId) && item.msgList.length > 0
            )
            .map(item => {
              let opponentName;
              let opponentId;
              let opponentAvatar = ''; // 默认头像

              // 🌟 核心优化：判断角色并提取对方信息
              if (item.callerId === currentUserId) {
                // 当前用户是发起者 (caller)，对方是接收者 (receiver)
                opponentName = item.receiver || '未知用户';
                opponentId = item.receiverId;
                // 实际项目中，您可能需要 item.receiverAvatarPath 字段
                // opponentAvatar = item.receiverAvatarPath; 
              } else if (item.receiverId === currentUserId) {
                // 当前用户是接收者 (receiver)，对方是发起者 (caller)
                opponentName = item.caller || '未知用户';
                opponentId = item.callerId;
                // 实际项目中，您可能需要 item.callerAvatarPath 字段
                // opponentAvatar = item.callerAvatarPath;
              } else {
                // 理论上不应该出现，但作为安全措施
                return null;
              }
              const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
                'https://api.dazipal.cn/dazipal'
              // 返回增强后的对话对象
              // 🌟 建议：在此处处理上个问题提到的“空消息”过滤逻辑
              const msgList = item.msgList || [];
              // 找第一条不为空的有效消息作为最后一条消息展示
              const lastValidMsg = msgList.find(m => (m.msgContent && m.msgContent.trim()) || m.msgPath);
              return {
                ...item,
                unreadCount: item.unreadCount || 0, // 确保取到了这个值
                avatarUrl: userInfo.id === item.receiverId ? (item.callerAvatarPath ?
                  `${env}${item.callerAvatarPath}` : '') : (item.receiverAvatarPath ?
                  `${env}${item.receiverAvatarPath}` : ''),
                opponentName: opponentName, // 列表展示的对方昵称/用户名
                opponentId: opponentId, // 对方ID，用于跳转或后续操作
                opponentAvatar: opponentAvatar, // 对方头像路径
                lastMessage: (() => {
                  if (!lastValidMsg) return ''; // 没消息显示空白
                  if (this.isImagePath(lastValidMsg.msgPath)) return '[图片]';
                  return lastValidMsg.msgContent;
                })()
              };
            })
            // 过滤掉在映射中返回 null 的项
            .filter(item => item !== null);
          // console.log('processedChatList', processedChatList)
          // 2. 更新 chatList
          this.chatList = processedChatList;
        } catch (error) {
          // 2. 根据状态进行差异化提示
          if (!getToken() || (error && error.code === 401)) {
            // 针对未注册/未登录用户的提示
            uni.showToast({
              title: '登录后查看更多',
              icon: 'none',
              duration: 2000
            });
          } else {
            // 针对网络波动或其他系统异常的提示
            uni.showToast({
              title: '加载列表失败，请稍后再试',
              icon: 'none'
            });
          }
        }
      },
      isImagePath(content) {
        const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
        if (typeof content !== 'string') {
          return false;
        }
        const lowerCaseContent = content.toLowerCase();
        // 检查内容是否包含文件路径特征 (例如 '/' 或 '.')
        if (!lowerCaseContent.includes('/')) {
          return false;
        }
        // 遍历所有支持的后缀进行检查
        return IMAGE_EXTENSIONS.some(ext => lowerCaseContent.endsWith(ext));
      },
      uptoChat(item) {
        // console.log('item', item)
        uni.navigateTo({
          url: `/pages/chat/index?id=${item.id}`
        })
      }
    }
  }
</script>

<style lang="less" scoped>
  /* 主内容区域 - 核心修改在这里 */
  .main-content-area {
    position: absolute;
    left: 0;
    right: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    background-color: #f8fafc;
  }

  .msg-header {
    padding: 40rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;

    .left-title {
      font-size: 40rpx;
      font-weight: bold;
    }

    .right-title {
      .notice {
        font-size: 48rpx;
        color: #000;
      }
    }
  }

  .msg-content {
    padding: 0 40rpx;

    .has-msg {
      background-color: #fff;
      display: flex;
      align-items: center;
      height: 174rpx;
      padding: 20rpx;
      box-sizing: border-box;
      border-radius: 30rpx;
      border: 2rpx solid rgba(255, 107, 107, 0.1);
      margin-bottom: 20rpx;
      margin-right: 10rpx;
      overflow: hidden;

      .avatar {
        width: 130rpx;
        height: 130rpx;
        background-color: #ccc;
        border-radius: 50%;
        background-size: cover;
        /* 自适应容器，按比例缩放 */
        background-position: center;
        /* 居中显示图片 */
        background-repeat: no-repeat;
        /* 防止背景图片重复 */
      }

      .avatar-image {
        width: 130rpx;
        height: 130rpx;
        border-radius: 50%;
      }

      .avatar-placeholder {
        width: 130rpx;
        height: 130rpx;
        // 保持圆形
        border-radius: 50%;
        overflow: hidden;
        // 移除 padding 和 box-sizing，让图片内容占满 200rpx
        // 占位符背景色和边框
        background-color: #efece8;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        // 如果需要白色外描边效果，可以使用 box-shadow 替代 border：
        /* box-shadow: 0 0 0 4rpx #ffffff, 0 0 0 6rpx @border-color; 
      */

        ::v-deep .placeholder-icon {
          font-size: 50rpx;
          color: #c6c3bd;
        }
      }

      /* Vant 滑动单元格右侧按钮样式 */
      .van-swipe-cell__right {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 65px;
        /* 与 right-width 保持一致 */
        height: 100%;
        font-size: 28rpx;
        color: #ffffff;
        background-color: #ee0a24;
        /* Vant 危险色 */
      }

      .user-info {
        display: flex;
        flex-direction: column;
        margin-left: 28rpx;
        flex: 1;
        /* --- 新增关键属性 --- */
        overflow: hidden;
        /* ------------------ */

        .user-title {
          font-size: 30rpx;
          color: #000;
          margin-bottom: 12rpx;
          // 移除 min-width: 70%，改为宽度 100% 并处理溢出
          width: 100%;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .user-content {
          // 移除 min-width: 70%
          width: 100%;
          font-size: 24rpx;
          color: #23191899;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .badge {
        min-width: 40rpx;
        height: 40rpx;
        background-color: #ff6b6b;
        color: #ffffff;
        font-size: 20rpx;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-left: 20rpx;
        /* 确保即使左侧内容再长，红点也不会被挤扁 */
        flex-shrink: 0;
      }
    }

    .no-msg {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 314rpx;
      background-color: #f9ddde;
      border-radius: 30rpx;

      .msg-icon {
        width: 200rpx;
        height: 200rpx;
      }
    }

    .empty-state-card {
      margin-top: 20rpx;
      height: 320rpx;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background-color: #f9ddde;
      /* 图中浅红色的背景 */
      border-radius: 20rpx;
    }

    .empty-icon {
      width: 200rpx;
      height: 200rpx;
      margin-bottom: 20rpx;
    }

    .empty-text {
      font-size: 28rpx;
      color: #000;
      /* 稍微深一点的红色文字 */
    }
  }

  /* Vant 滑动单元格右侧按钮样式 */
  ::v-deep .van-swipe-cell__right {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 120rpx;
    /* 与 right-width 保持一致 */
    height: 100%;
    font-size: 28rpx;
    color: #ffffff;
    background-color: #ff6b6b;
    /* Vant 危险色 */
    border-radius: 30rpx;
  }
</style>