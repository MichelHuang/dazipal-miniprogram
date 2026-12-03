<template>
  <view class="container">
    <NavSubBar :height="`${globalData.navBarHeight}`" :type="currentTab" />
    <scroll-view scroll-y="true" @scroll="handleScroll" :scroll-top="scrollTopValue" class="main-content-area" :style="{
      bottom: tabBarHeightPx + 'px',
      top: globalData.navBarHeight + 'px'
    }">

      <view class="banner-image-container">
        <image :src="bannerDetail.imageUrl" mode="aspectFill" class="banner-image"></image>
      </view>

      <view class="detail-card">
        <view class="title">{{ bannerDetail.title }}</view>

        <view class="meta-info">
          <van-icon name="clock-o" /> <text class="info">{{ bannerDetail.date }}</text>
        </view>
        <view class="meta-info">
          <van-icon name="location-o" class="icon-location" />
          <text class="info">{{ bannerDetail.location }}</text>
        </view>

        <!--        <view class="tags-container">
          <text class="tag tag-yimei">医美</text>
          <text class="tag tag-huodong">活动</text>
        </view> -->

        <view class="tag-list tags-container">
          <view v-for="(item, index) in tags" :key="index" class="tag">{{item}}</view>
        </view>

        <rich-text :nodes="bannerDetail.contentHtml"></rich-text>

        <!--        <view class="discount-section">
          <view class="section-title">折扣详情</view>
          <ul class="discount-list">
            <li>所有护理项目 5% 折扣</li>
            <li>DaziPal 用户专享</li>
            <li>到店出示此页面即可享受折扣</li>
          </ul>
        </view> -->
      </view>
      <view class="bottom-actions" v-if="canManage || canInteract">

        <template v-if="canManage">
          <view class="action-btn btn-primary" hover-class="btn-hover-primary" @click="handleEdit">修改</view>
          <view class="action-btn btn-secondary" hover-class="btn-hover-secondary" @click="handleDelete">删除</view>
        </template>

        <template v-else-if="canInteract">
          <view class="action-btn btn-primary" hover-class="btn-hover-primary" @click="handleReserve">预约</view>
          <view class="action-btn btn-secondary" hover-class="btn-hover-secondary" @click="handleCollect">
            <view v-if="!bannerDetail.bookmarked">收藏</view>
            <view v-else>
              <van-icon name="passed" custom-class="success" />
              <text>已收藏</text>
            </view>
          </view>
        </template>

      </view>
    </scroll-view>

    <CustomTabBar :currentTab="currentTabs" ref="customTabBar" />
  </view>
</template>

<script>
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import NavSubBar from '../navbar/navSubBar.vue'
  import CustomTabBar from '../tabbar/CustomTabBar.vue'
  import {
    getPushDetail,
    addBookMark,
    cancelBookMark,
    delPush,
    delAdminpush // 🌟 导入管理员删除接口
  } from '../../api/push'
  import {
    addChat,
    getChatList
  } from '../../api/chat'
  import {
    decodeInterests
  } from '../../utils/method.js'
  // 假设您在 utils/token.js 中定义了 getToken 方法
  import {
    getToken
  } from '../../utils/token.js'
  import {
    getUserInfo
  } from '../../utils/storage.js'
  export default {
    mixins: [tabbarMixin],
    components: {
      NavSubBar,
      CustomTabBar
    },
    data() {
      return {
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0,
          menuTop: 0,
          menuHeight: 0,
        },
        scrollTopValue: 0,
        tabBarHeightPx: 0,
        lastScrollTop: 0,
        currentTabs: '/pages/index/HomeComponent',
        currentTab: '/pages/detail/bannerDetail',

        // 🌟 新增：用于存储从 onLoad 接收的 ID
        bannerId: null,
        // 🌟 新增：用于渲染详情页面的数据结构
        bannerDetail: {
          title: '加载中...',
          date: '',
          location: '',
          description: '',
          imageUrl: '',
          bookmarked: '',
          ownerId: '',
          id: null // 🌟 必须添加 ID 字段
        },
        isToggling: false, // 状态锁，防止重复点击
        tags: []
      }
    },
    computed: {
      // 🌟 新增：判断是否是管理员
      isAdmin() {
        const userInfo = getUserInfo();
        return userInfo && userInfo.privilege === 65535;
      },
      // 权限 A：修改/删除权限
      canManage() {
        const userInfo = getUserInfo();
        const detail = this.bannerDetail;
        if (!userInfo || !detail) return false;

        if (this.isAdmin) return true; // 管理员总能管理

        const isOwner = userInfo.id == detail.ownerId;
        const isAdminGenerated = detail.pushStatus === 256;

        // 普通用户：是本人 且 不是管理员代发的Banner
        return isOwner && !isAdminGenerated;
      },

      // 权限 B：互动权限 (预约/收藏)
      canInteract() {
        const userInfo = getUserInfo();
        const detail = this.bannerDetail;
        if (!userInfo || !detail) return true; // 默认允许互动

        const isOwner = userInfo.id == detail.ownerId;

        // 如果是本人，则隐藏互动按钮（无论是不是Banner）
        // 因为自己确实没必要私信/收藏自己
        return !isOwner;
      },
      isMyPush() {
        // 1. 获取当前登录用户信息
        const userInfo = getUserInfo();
        // 2. 获取当前帖子的所有者ID
        const ownerId = this.bannerDetail.ownerId;

        // 3. 检查用户是否登录且ID匹配
        // 使用 == 进行宽松比较，以防 ownerId 是字符串而 userInfo.id 是数字
        return userInfo && ownerId && userInfo.id == ownerId;
      },
    },
    onLoad(options) {
      this.getInitLogoHeight() // 自适应导航栏logo高度
      this.getTabBarHeight()
      // 🌟 获取 URL 中的 id 参数
      if (options.id) {
        this.bannerId = options.id;

      } else {
        // uni.showToast({
        //   title: '缺少活动ID',
        //   icon: 'error'
        // });
      }
    },
    onShow() {
      this.getBannerDetail(this.bannerId);
    },
    methods: {
      goBack() {
        uni.navigateBack()
      },
      // 🌟 1. 滚动事件处理器：实时记录滚动值
      handleScroll(e) {
        // e.detail.scrollTop 即为当前的滚动距离
        this.lastScrollTop = e.detail.scrollTop;
      },
      convertToHtml(content) {
        if (!content) return '';

        const baseStyle = 'font-size: 26rpx !important; color: #595959; line-height: 1.8;';

        // 🌟 核心修改：匹配 \n (换行), \r (回车), \\n (字面量反斜杠+n), 以及 ↵ (您看到的符号)
        // 
        // 1. \r|\n：匹配实际的换行/回车控制字符
        // 2. \\n：匹配字符串中的字面量 "\n" (如您第一个示例中所示)
        // 3. ↵：匹配您看到的那个符号 (如果它不是控制字符，而是普通文本字符)
        const regex = /\r|\n|\\n|↵/g;
        let html = content.replace(regex, '<br/>');

        // 2. 列表符号修正：
        html = html.replace(/<br\/>\s*·/g, '<br/><span style="padding-left: 10rpx;">&bull;</span> ');

        // 3. 处理可能出现在文本开头的列表项
        html = html.replace(/^·/g, '<span style="padding-left: 10rpx;">&bull;</span> ');

        // 4. 将整个内容包装在一个带基础样式的 div 中
        return `<div style="padding-top: 30rpx; ${baseStyle}">${html}</div>`;
      },
      // 🌟 核心：获取轮播图/帖子详情数据
      async getBannerDetail(id) {
        // if (!getToken()) {
        //   uni.showToast({
        //     title: '请先登录',
        //     icon: 'none'
        //   });
        //   return;
        // }

        try {
          // 接口文档显示是 /push/get，参数为 id
          const {
            data
          } = await getPushDetail({
            id: id
          });

          // 拼接域名 (使用您之前提供的域名)
          const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
            'https://api.dazipal.cn/dazipal';

          const detail = data;

          if (detail) {
            // 将 pushTime 秒级时间戳转换为日期字符串
            const pushDate = detail.pushTime ? new Date(detail.pushTime * 1000).toLocaleDateString() : '时间未知';
            this.tags = decodeInterests(detail.interests)
            // console.log('tags', this.tags);
            this.bannerDetail = {
              title: detail.pushTitle || '无标题活动',
              // 示例图片上的日期格式是“2025年12月31日”
              date: pushDate,
              location: (detail.pushArea || '') + (detail.pushAddress ? ' ' + detail.pushAddress : ''),
              description: detail.pushContent || '暂无描述',
              contentHtml: this.convertToHtml(detail.pushContent || '暂无描述'),
              imageUrl: detail.imagePath ? env + detail.imagePath : '', // 拼接图片路径
              // 还可以添加更多字段，如 isCollected 等用于控制收藏按钮状态
              isCollected: detail.bookmarked || false,
              ...detail
            };
          }

        } catch (error) {
          console.error('获取活动详情失败', error);
          uni.showToast({
            title: '加载详情失败',
            icon: 'none'
          });
        }
      },
      handleEdit() {
        uni.navigateTo({
          url: `/pages/index/addComponent?pushId=${this.bannerDetail.id}`
        });
      },
      async handleDelete() {
        uni.showModal({
          title: '提示',
          content: '确定要删除该活动吗？删除后将无法恢复。',
          success: async (res) => {
            if (res.confirm) {
              uni.showLoading({
                title: '处理中...'
              });
              try {
                if (this.isAdmin) {
                  // 管理员身份：调用 delAdminpush
                  await delAdminpush({
                    id: this.bannerDetail.id
                  });
                } else {
                  // 普通用户（发帖者）：调用 delPush
                  await delPush({
                    id: this.bannerDetail.id
                  });
                }

                uni.hideLoading();
                uni.showToast({
                  title: '已成功删除',
                  icon: 'success'
                });

                // 通知首页刷新
                uni.setStorageSync('needsRefresh', true);

                setTimeout(() => {
                  uni.navigateBack();
                }, 1000);
              } catch (error) {
                uni.hideLoading();
                uni.showToast({
                  title: '删除失败',
                  icon: 'none'
                });
              }
            }
          }
        });
      },
      // 🌟 占位方法：处理预约点击
      async handleReserve() {
        // 假设 getUserInfo, getChatList, addChat 都是已经导入的方法
        const userInfo = getUserInfo();
        // this.bannerDetail 应该在组件的 data 或父组件传递的 props 中包含
        const pushId = this.bannerDetail.id;
        const targetUserId = this.bannerDetail.ownerId; // 帖子发布者的ID，即对话的另一方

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
      },

      // 🌟 占位方法：处理收藏点击
      async handleCollect() {
        const userInfo = getUserInfo();
        if (!userInfo || !userInfo.id) {
          uni.showToast({
            title: '请先登录',
            icon: 'none'
          });
          return;
        }
        const pushId = this.bannerDetail.id;
        const isCollected = this.bannerDetail.bookmarked; // 当前收藏状态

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
        this.$set(this.bannerDetail, 'bookmarked', isAdding);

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
          this.$set(this.bannerDetail, 'bookmarked', isCollected); // 恢复到操作前的状态
        } finally {
          // 5. 清除状态锁
          this.isToggling = false;
        }
      }
    }
  }
</script>

<style lang="scss" scoped>
  /* 容器和基础布局 */
  .container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background-color: #f8fafc; // 页面背景
  }

  .main-content-area {
    position: absolute;
    left: 0;
    right: 0;
    overflow-y: auto;
    background-color: #f8fafc;
    -webkit-overflow-scrolling: touch;
    /* 为底部的固定按钮留出空间 */
  }

  /* --- 顶部图片区域 --- */
  .banner-image-container {
    height: 382rpx;
    /* 根据实际设计调整高度 */
    overflow: hidden;
    padding: 30rpx;

    .banner-image {
      border-radius: 30rpx;
      width: 100%;
      height: 100%;
    }
  }

  /* --- 信息卡片区域 --- */
  .detail-card {
    margin: 0 30rpx 20rpx;
    padding: 30rpx;
  }

  .title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
  }

  /* --- 元信息 (时间、地点) --- */
  .meta-info {
    display: flex;
    align-items: center;
    font-size: 26rpx;
    color: #64748B;
    margin-bottom: 15rpx;

    .info {
      margin-left: 10rpx;
    }

    .van-icon,
    .icon-time {
      font-size: 30rpx;
      margin-right: 10rpx;
      color: #999;
    }

    .location-text {
      margin-left: 20rpx;
    }
  }

  /* --- 标签区域 --- */
  .tags-container {
    display: flex;
    flex-wrap: wrap;
    margin-top: 40rpx;
    margin-bottom: 20rpx;
  }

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

  /* --- 详情内容 --- */
  .description {
    font-size: 30rpx;
    color: #333;
    line-height: 1.8;
    margin-top: 30rpx;
  }

  /* --- 折扣详情 --- */
  .discount-section {
    padding-top: 40rpx;

    .section-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 20rpx;
    }

    .discount-list {
      font-size: 28rpx;
      color: #666;
      padding-left: 30rpx;

      li {
        line-height: 1.8;
      }
    }
  }

  /* --- 底部固定操作栏 --- */
  .bottom-actions {
    height: 120rpx;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 30rpx 60rpx 30rpx;
    z-index: 99;
  }

  .action-btn {
    height: 84rpx;
    line-height: 84rpx;
    border-radius: 40rpx;
    font-size: 28rpx;
    font-weight: 500;
    text-align: center;
    margin: 0;
    padding: 0;
    // 🌟 确保 view 具有块级/弹性属性
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box; // 确保 padding/border 不影响总宽度/高度

    // ⚠️ 如果您之前有针对 button::after 的样式，现在可以删除了
  }

  .btn-primary {
    flex: 1;
    background-color: #ff6b6b;
    color: #ffffff;
    margin-right: 20rpx;
  }

  // 🌟 新增：主要按钮的点击态样式
  .btn-hover-primary {
    opacity: 0.9;
    background-color: darken(#ff6b6b, 5%); // 降低颜色亮度实现点击效果
  }

  .btn-secondary {
    flex: 1;
    background-color: #ffffff;
    color: #ff6b6b;
    border: 2rpx solid #ff6b6b;
  }

  // 🌟 新增：次要按钮的点击态样式
  .btn-hover-secondary {
    background-color: #f7f7f7; // 浅灰色背景点击效果
    opacity: 0.9;
  }
</style>