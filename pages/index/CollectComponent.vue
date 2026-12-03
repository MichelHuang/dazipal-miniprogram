<template>
  <view class="container">
    <NavBar :height="globalData.navBarHeight" />
    <view class="main-content-area" :style="{
      bottom: tabBarHeightPx + 'px',
      top: globalData.navBarHeight + 'px'
    }">
      <view class="collect-header">
        <view class="collect-title">
          收藏
        </view>
      </view>

      <view class="collect-tabs">
        <view class="tab-wrap">
          <view :class="['tab-item', { 'active-tab': currentTab === 'explore' }]" @tap="changeTab('explore')">
            搭子探索
          </view>
          <view :class="['tab-item', { 'active-tab': currentTab === 'activity' }]" @tap="changeTab('activity')">
            活动
          </view>
        </view>
      </view>

      <view class="collect-content">
        
        <view class="empty-state-card" v-if="isEmpty">
          <image class="empty-icon"
            src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1762226613999x927485271090351200/time-management.svg"
            mode="aspectFit"></image>
          <text class="empty-text">你还没有收藏</text>
        </view>
        
        <view v-else-if="currentTab === 'explore' || currentTab === 'activity'">
          <view class="post-card" v-for="(item, index) in currentPosts" :key="item.id" @click="uptoDetail(item)">
            <view class="post-card-head">
              <view class="post-image-placeholder">
                <image class="post-image"
                  :src="item.url || `https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg`"
                  mode="aspectFit"></image>
              </view>
              <view class="post-content">
                <text class="post-title">{{ item.title }}</text>
                <text class="post-meta">{{ item.date }}</text>
                <view class="post-location">
                  <van-icon name="location-o" class="icon" /> <text class="icon-name">{{ item.location }}</text>
                </view>
              </view>
            </view>
            <view class="post-card-bottom">
                
                <template v-if="currentTab === 'activity' && item.richTextContent">
                    <!-- <rich-text class="post-description rich-text-content" :nodes="item.richTextContent"></rich-text> -->
                </template>
                <template v-else>
                    <text class="post-description">{{item.text}}</text>
                </template>

              <view class="tags">
                <view class="tag-layout">
                  <text class="tag" v-for="(res, resIndex) in item.tag" :key="resIndex">{{res}}</text>
                </view>
                <image @click.stop="toggleCollect(item, index)"
                  :src="item.bookmark ? '/static/icon/bookmark-active.png' : '/static/icon/bookmark.svg'"
                  class="collect" mode="aspectFit"></image>
              </view>
            </view>
          </view>
        </view>

      </view>
    </view>
    <CustomTabBar :currentTab="routeTab" ref="customTabBar" />
  </view>
</template>

<script>
  import CustomTabBar from '../tabbar/CustomTabBar.vue'
  import NavBar from '../navbar/navBar.vue'
  // 在页面组件中引用混入
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import {
    getPushList,
    addBookMark,
    cancelBookMark
  } from '../../api/push.js'
  import {
    decodeInterests,
    formatPushDateTime
  } from '../../utils/method.js'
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
        currentTab: 'explore', // 默认选中“搭子探索” Tab
        routeTab: '/pages/index/CollectComponent',
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0,
          menuTop: 0,
          menuHeight: 0,
        },
        tabBarHeightPx: 0,
        
        // 核心修改：分离数据数组
        explorePosts: [], // 搭子探索数据 (ownerId != 101)
        activityPosts: [], // 活动数据 (ownerId == 101)

        isLoading: false, // 统一处理加载状态
        isToggling: false, // 状态锁，防止重复点击收藏
      }
    },
    computed: {
      // 动态计算属性：根据当前 Tab 决定渲染哪个数组
      currentPosts() {
        return this.currentTab === 'explore' ? this.explorePosts : this.activityPosts;
      },
      // 动态计算空状态
      isEmpty() {
        // 当数据列表为空且不在加载中时，显示空状态
        return this.currentPosts.length === 0 && !this.isLoading;
      }
    },
    onLoad() {
      this.getInitLogoHeight() // 自适应导航栏logo高度
      this.getTabBarHeight()
    },
    onShow() {
      // onShow 时加载所有收藏数据，并根据 ownerId 分离
      this.getCollectedPosts(true)
    },
    methods: {
        
      // 🌟 新增方法：将文本内容转换为 rich-text 所需的 HTML 格式
      convertToHtml(content) {
        if (!content) return '';

        // 基础样式：统一控制字体、颜色、行高
        const baseStyle = 'font-size: 26rpx; color: #000; line-height: 1.8;';

        // 1. 核心修正：使用正则表达式的全局标志 /g 替换所有的 \n 为 <br/>
        let html = content.replace(/\\n/g, '<br/>');

        // 2. 列表符号修正：识别换行后紧跟的中文实心点 `·`，替换为带样式的 HTML 实体圆点
        // uni-app 的 rich-text 对内嵌 style 限制较多，但为了格式，我们尝试添加一个左边距
        // 目标：将 '<br/> ·' 转换为 '<br/><span style="margin-left: 10rpx;">&bull;</span> '
        html = html.replace(/<br\/>\s*·/g, '<br/><span style="display: block; padding-left: 20rpx; text-indent: -10rpx;">&bull;</span> ');

        // 3. 将整个内容包装在一个带基础样式的 div 中
        // 注意：rich-text 在 uni-app 中对外部 div 样式支持有限，但尝试使用，主要样式仍需在外部 CSS 中控制
        return `<div style="${baseStyle} overflow: hidden; height: 100%;">${html}</div>`;
      },
      
      // 🌟 核心方法：加载所有收藏，并根据 Tab 类型进行过滤和分离
      async getCollectedPosts(isInitialLoad = false) {
        if (this.isLoading && !isInitialLoad) return;

        // 仅在首次加载或强制刷新时清空数据
        if (isInitialLoad) {
          this.explorePosts = [];
          this.activityPosts = [];
        }

        this.isLoading = true;

        try {
          // 接口调用：获取所有收藏的帖子列表
          const { data } = await getPushList({ bookmarked: true });

          const rawPosts = data || [];
          const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
            'https://api.dazipal.cn/dazipal';
          
          // 🌟 核心过滤逻辑
          rawPosts.forEach(post => {
            const tags = decodeInterests(post.interests);
            const isActivity = post.ownerId == 101; // 判断是否为活动
              
            const processedPost = {
              id: post.id,
              title: post.pushTitle,
              date: new Date(post.pushTime * 1000).toLocaleDateString(), 
              location: post.pushArea + (post.pushAddress ? ' · ' + post.pushAddress : ''),
              text: post.pushContent,
              tag: tags,
              url: post.imagePath ? env + post.imagePath : '', 
              bookmark: post.bookmarked || false,
              ownerId: post.ownerId,
              // 🌟 新增：如果是活动，预处理其内容为 HTML
              richTextContent: isActivity ? this.convertToHtml(post.pushContent) : null 
            };
            
            // ownerId 101 为活动，其他为搭子探索
            if (isActivity) { 
              this.activityPosts.push(processedPost);
            } else {
              this.explorePosts.push(processedPost);
            }
          });
          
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
        } finally {
          this.isLoading = false;
        }
      },
      
      // 切换 Tab 方法
      changeTab(tabName) {
        if (this.currentTab !== tabName) {
          this.currentTab = tabName;
        }
      },
      
      // 跳转到详情页
      uptoDetail(item) {
        if (item.ownerId === 101) {
          uni.navigateTo({
            url: `/pages/detail/bannerDetail?id=${item.id}`
          })
        } else {
          uni.navigateTo({
            url: `/pages/detail/detailComponent?pushId=${item.id}`
          })
        }
      },
      
      // 收藏/取消收藏操作
      async toggleCollect(item, index) {
        if (this.isToggling) return;

        const currentArray = this.currentTab === 'explore' ? this.explorePosts : this.activityPosts;
        
        const pushId = item.id;
        const isCollected = item.bookmark; 

        const isAdding = !isCollected;
        const successTitle = isAdding ? '收藏成功' : '已取消收藏';
        const failTitle = isAdding ? '收藏失败，请重试' : '取消失败，请重试';

        this.isToggling = true;
        this.$set(currentArray[index], 'bookmark', isAdding); 

        try {
          if (isAdding) {
            await addBookMark({ pushId: pushId });
          } else {
            await cancelBookMark({ pushId: pushId });
          }

          uni.showToast({
            title: successTitle,
            icon: 'success',
            duration: 1000
          });
          
          // 优化：如果取消收藏成功，立即将该项从列表中移除
          if (!isAdding) {
              currentArray.splice(index, 1);
          }

        } catch (error) {
          console.error('收藏操作失败', error);
          uni.showToast({
            title: failTitle,
            icon: 'none'
          });

          this.$set(currentArray[index], 'bookmark', isCollected); 
        } finally {
          this.isToggling = false;
        }
      },
    }
  }
</script>

<style lang="less" scoped>
  /* 主内容区域 - 核心修改在这里 */
  @border-color: #eee;
  @bg-light: #f5f5f5;

  .main-content-area {
    position: absolute;
    left: 0;
    right: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    background-color: #f8fafc;
  }

  .collect-header {
    padding: 40rpx 40rpx 0;
    /* 调整底部间距，让 Tab 靠近 */

    .collect-title {
      font-size: 48rpx;
      /* 标题字号稍大 */
      font-weight: bold;
      margin-bottom: 40rpx;
      /* 与 Tab 区域保持距离 */
    }
  }

  // --- Tab 切换样式 ---
  .collect-tabs {
    padding: 0 40rpx 40rpx;
  }

  .tab-wrap {
    display: flex;
    height: 74rpx;
    border-radius: 20rpx;
    /* 使整个 Tab 区域看起来圆润 */
    background-color: #f8f2f4;
    /* 背景色使 Tab 更像一个整体 */
    overflow: hidden;
    /* 确保 Tab 项不会超出圆角 */
  }

  .tab-item {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 24rpx;
    color: #ff6b6b;
    transition: all 0.2s;

    // 模拟未选中 Tab 的样式
    &:first-child {
      background-color: #f8f2f4;
      border-radius: 20rpx;
    }

    &:last-child {
      background-color: #f8f2f4;
      border-radius: 20rpx;
    }
  }

  // 选中 Tab 的样式
  .active-tab {
    color: #fff;
    font-weight: bold;
    background-color: #ff6b6b !important;
    /* 图中红色的背景 */
    border-radius: 20rpx !important;
    /* 确保选中项看起来是圆角 */
  }


  // --- 空状态卡片样式 ---
  .collect-content {
    padding: 0 40rpx;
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

  .post-card {
    margin-bottom: 30rpx;
    padding-bottom: 30rpx;
    background-color: #fff;
    padding: 30rpx 24rpx;
    border-radius: 30rpx;
    border: 2rpx solid rgba(255, 107, 107, 0.1);
    /* 帖子之间的分隔线 */
    position: relative;
    overflow: hidden;

    .post-card-head {
      display: flex;
    }

    .post-image-placeholder {
      width: 154rpx;
      height: 154rpx;
      border-radius: 30rpx;
      background-color: @bg-light;
      margin-right: 40rpx;
      flex-shrink: 0;

      /* 不压缩 */
      .post-image {
        width: 100%;
        height: 100%;
      }

      &.bg-secondary {
        background-color: #f7e6f0;
        /* 第二个帖子图片背景色不同 */
      }
    }

    .post-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .post-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #000;
      /* 修正后的多行省略样式 */
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      /* 限制为 2 行，超出后显示省略号 */
      overflow: hidden;
      margin-bottom: 10rpx;
    }

    .post-meta {
      font-size: 26rpx;
      color: #64748B;
      margin-bottom: 10rpx;
    }

    .post-location {
      font-size: 26rpx;
      color: #64748B;
      margin-bottom: 16rpx;

      .icon {
        font-size: 26rpx;
      }

      .icon-name {
        margin-left: 10rpx;
      }
    }

    .post-description {
      font-size: 30rpx;
      color: #000;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      /* 最多显示两行 */
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin: 24rpx 0 12rpx;
      
    }

    .tags {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 10rpx;
    }

    .tag-layout {
      display: flex;
      flex-wrap: wrap; /* 允许标签换行，以防过多 */
    }
    
    .tag {
      display: inline-block;
      padding: 4rpx 15rpx;
      background-color: #ffefe8;
      /* 逛街标签背景色 */
      color: #B3B3B3;
      /* 逛街标签文字色 */
      font-size: 28rpx;
      border-radius: 8rpx;
      height: 44rpx;
      border-radius: 30rpx;
      line-height: 44rpx;
      text-align: center;
      margin-right: 10rpx;
      margin-bottom: 10rpx; /* 标签底部增加间距 */
    }

    /* 🌟 核心修改：移除最后一个元素的右边距 */
    .tag:last-child {
      margin-right: 0;
    }

    .collect {
      width: 66rpx;
      height: 66rpx;
    }
  }
</style>