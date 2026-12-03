<template>
  <view class="container">
    <NavBar :height="globalData.navBarHeight" />
    <scroll-view scroll-y="true" @scroll="handleScroll" :scroll-top="scrollTopValue" class="main-content-area" :style="{
      bottom: tabBarHeightPx + 'px',
      top: globalData.navBarHeight + 'px'
    }">
      <view class="banner-area">
        <view v-if="isBannerLoading" class="banner-skeleton">
        </view>

        <swiper class="swiper-banner" indicator-dots="true" autoplay="true" interval="3000" circular="true"
          v-else-if="bannerList.length > 0">
          <swiper-item v-for="(item, index) in bannerList" :key="index">
            <image :src="item.src" mode="aspectFill" class="banner-image" @click="uptoSwiper(item)"></image>
          </swiper-item>
        </swiper>

        <view class="banner-placeholder" v-else>
          <image
            src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg"
            mode="widthFix" class="placeholder-image"></image>
          <text class="placeholder-text">暂无活动</text>
        </view>
      </view>

      <view class="service-grid">
        <view class="grid-item" v-for="(item, index) in gridData" :key="index" @click="uptoGrid(item, 'interest')">
          <view class="icon-placeholder">
            <image class="grid-image" :src="item.url" mode="aspectFill"></image>
          </view>
          <text class="item-text">{{item.title}}</text>
        </view>
      </view>

      <view class="hot-areas-section">
        <text class="section-title" style="margin-bottom: 20rpx;">热门地区</text>
        <view class="area-list">
          <view class="area-item" v-for="(item, index) in areaData" :key="index" @click="uptoGrid(item, 'region')">
            <view class="area-bg-placeholder">
              <image class="area-image" :src="item.url" mode="aspectFill"></image>
            </view>
            <text class="area-name">{{item.title}}</text>
          </view>
        </view>
      </view>

      <view class="explore-section">
        <view class="section-header">
          <text class="section-title">搭子探索</text>
          <view class="more-icon-placeholder" @click="uptoGrid('', '')">
            <image class="back" src="../../static/icon/back.svg" mode="aspectFit"></image>
          </view>
        </view>

        <view class="post-card" v-for="(item, index) in posts" :key="index" @click="uptoDetail(item)">
          <view class="post-card-head">
            <view class="post-image-placeholder">
              <!-- 🌟 情况1: 审核通过且有图片 - 正常显示图片 -->
              <image v-if="item.mediaSafeStatus === 1 && item.url" class="post-image" :src="item.url" mode="aspectFill">
              </image>

              <!-- 🌟 情况2: 审核不通过 - 显示违规提示 -->
              <view v-else-if="item.mediaSafeStatus === -1" class="image-violation">
                <image class="post-image placeholder-bg"
                  src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg"
                  mode="aspectFill">
                </image>
                <view class="violation-mask">
                  <text class="violation-text">违规图片</text>
                </view>
              </view>

              <!-- 🌟 情况3: 审核中或未审核 - 显示审核中提示 -->
              <view v-else class="image-reviewing">
                <image class="post-image placeholder-bg"
                  src="https://2fea428f84572a7c38ef767dfea04346.cdn.bubble.io/f1761527686357x695146313526923800/picture%20%283%29.svg"
                  mode="aspectFill">
                </image>
                <view class="reviewing-mask" v-if="item.imagePath">
                  <text class="reviewing-text">审核中</text>
                </view>
              </view>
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
            <text class="post-description">{{item.text}}</text>
            <view class="tags">
              <view class="tag-layout">
                <text class="tag" v-for="(res, resIndex) in item.tag" :key="resIndex">{{res}}</text>
              </view>
              <image @click.stop="toggleCollect(item, index)"
                :src="item.bookmark ? '/static/icon/bookmark-active.png' : '/static/icon/bookmark.svg'" class="collect"
                mode="aspectFit"></image>
            </view>
          </view>
        </view>

        <view class="load-more">
          <text class="load-more-text" @click="loadMorePosts">
            <template v-if="isLoading">
              正在加载...
            </template>
            <template v-else-if="!isLoggedIn">
              登录后查看更多
            </template>
            <template v-else-if="isNoMore">
              到底了~
            </template>
            <template v-else>
              查看更多
            </template>
          </text>
        </view>
      </view>
    </scroll-view>

    <CustomTabBar :currentTab="currentTab" ref="customTabBar" />
  </view>

</template>

<script>
  import CustomTabBar from '../tabbar/CustomTabBar.vue'
  import NavBar from '../navbar/navBar.vue'
  import {
    authLogin
  } from '../../api/login.js'
  import {
    getPushList,
    addBookMark,
    cancelBookMark
  } from '../../api/push.js'
  import {
    getToken,
    setToken,
    removeToken
  } from '../../utils/token.js'
  import {
    setUserInfo,
    removeUserInfo
  } from '../../utils/storage.js'
  import {
    checkLogin
  } from '../../utils/method.js'
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  export default {
    mixins: [tabbarMixin],
    data() {
      // 复制您原有的 postData 模板，用于生成新数据
      const basePostData = [{
          title: '寻找圣水洞快闪店搭子 (新)',
          date: '2025年11月28日',
          location: '圣水',
          text: '新加载的帖子：圣水洞新开了好多快闪店，像全部打卡！有人一起吗？',
          tag: ['逛街'],
          url: '/static/element/sub-banner01.jpg',
          isCollected: false
        },
        {
          title: '美容诊所体验！一起do脸 (新)',
          date: '2025年11月28日',
          location: '江南',
          text: '新加载的帖子：圣水洞新开了好多快闪店，像全部打卡！有人一起吗？',
          tag: ['医美'],
          url: '/static/element/sub-banner02.jpg',
          isCollected: false
        }
      ];
      const interestTags = [
        // Bit 0: 咖啡店 (2^0 = 1)
        {
          name: '咖啡店',
          value: 0
        },
        // Bit 1: K-Pop (2^1 = 2)
        {
          name: 'K-Pop',
          value: 1
        },
        // Bit 2: 拍照 (2^2 = 4)
        {
          name: '拍照',
          value: 2
        },
        // Bit 3: 逛街 (2^3 = 8)
        {
          name: '逛街',
          value: 3
        },
        // Bit 4: 美术馆 (2^4 = 16)
        {
          name: '美术馆',
          value: 4
        },
        // Bit 5: 景点 (2^5 = 32)
        {
          name: '景点',
          value: 5
        },
        // Bit 6: 爬山 (2^6 = 64)
        {
          name: '爬山',
          value: 6
        },
        // Bit 7: 医美 (2^7 = 128)
        {
          name: '医美',
          value: 7
        },
        // Bit 8: 演唱会 (2^8 = 256)
        {
          name: '演唱会',
          value: 8
        },
        // Bit 9: 打卡 (2^9 = 512)
        {
          name: '打卡',
          value: 9
        },
        {
          name: '拼房',
          value: 10
        },
        {
          name: '拼车',
          value: 11
        },
        {
          name: '约饭',
          value: 12
        },
        {
          name: '追星',
          value: 13
        },
        {
          name: '团签',
          value: 14
        },
        {
          name: '其它',
          value: 15
        }
      ].map(item => ({
        name: item.name,
        bit: item.value, // 位索引 0-10
        powerOfTwo: 1 << item.value // 2的幂 1, 2, 4, 8...
      })); // 结构优化，便于位运算
      return {
        // 存储轮播图图片路径的数组
        bannerList: [],
        gridData: [{
            title: '拼房',
            url: '/static/element/pinfang.png'
          },
          {
            title: '拼车',
            url: '/static/element/pinche.png'
          },
          {
            title: '医美',
            url: '/static/element/yimei.png'
          },
          {
            title: '约饭',
            url: '/static/element/yuefan.png'
          },
          {
            title: '追星',
            url: '/static/element/zhuixing.png'
          },
          {
            title: '团签',
            url: '/static/element/tuanqian.png'
          }
        ],
        areaData: [{
            title: '明洞',
            url: '/static/element/mingdong.png'
          },
          {
            title: '弘大',
            url: '/static/element/hongda.png'
          },
          {
            title: '江南',
            url: '/static/element/jiangnan.png'
          },
          {
            title: '东大门',
            url: '/static/element/dongdamen.png'
          },
          {
            title: '圣水',
            url: '/static/element/shengshui.png'
          },
          {
            title: '蚕室',
            url: '/static/element/chanshi.png'
          }
        ],
        postData: [{
            title: '寻找圣水洞快闪店搭子',
            date: '2025年11月28日',
            location: '圣水',
            text: '圣水洞新开了好多快闪店，像全部打卡！有人一起吗？',
            tag: ['逛街'],
            url: '/static/element/sub-banner01.jpg',
            isCollected: false
          },
          {
            title: '美容诊所体验！一起do脸',
            date: '2025年11月28日',
            location: '江南',
            text: '圣水洞新开了好多快闪店，像全部打卡！有人一起吗？',
            tag: ['医美'],
            url: '/static/element/sub-banner02.jpg',
            isCollected: false
          }
        ],
        currentTab: '/pages/index/HomeComponent',
        scrollTop: 0,
        // 🌟 新增常量：用于生成新数据的模板
        basePostData: basePostData,
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        tabBarHeightPx: 0,
        scrollTopValue: 0,
        // 🌟 核心新增/修改
        posts: [], // 最终渲染的帖子数据
        allPosts: [], // 接口返回的所有帖子数据（为了模拟方便，实际分页接口可能不需要这个）
        currentPage: 1,
        pageSize: 10, // 🌟 建议从 5 改为 10 或 15
        isNoMore: false,
        isLoading: false,
        interestTags: interestTags, // 标签映射列表
        isToggling: false,
        // 用于记录用户滚动的最新位置（在 @scroll 事件中使用）
        lastScrollTop: 0,
        isBannerLoading: true,
        isLoggedIn: false,
        isReturningFromDetail: false // 🌟 新增：标记是否是从详情页返回
      }
    },
    components: {
      CustomTabBar,
      NavBar
    },
    // computed: {
    //   isLoggedIn() {
    //     setTimeout(() => {
    //       console.log(getToken());
    //       return getToken()
    //     }, 1000)
    //   }
    // },
    onLoad() {
      this.getInitLogoHeight() // 自适应导航栏logo高度
      this.getTabBarHeight()
      this.checkLoginState()
      this.getPushList(true);
    },
    // onShow 生命周期钩子
    onShow() {
      this.restoreScrollPosition();
      const needsRefresh = uni.getStorageSync('needsRefresh');
      if (getToken()) {
        // 1. 如果需要刷新（用户在详情页修改了数据）
        if (needsRefresh) {
          // **关键：重置分页，重新加载第一页数据**
          this.resetPagination();
          this.getPushList(true); // isInitialLoad = true, posts会被清空并重新加载第一页
        }
      } else {
        // 未登录状态下的逻辑（如果需要刷新，则重置登录状态并尝试重新认证）
        if (needsRefresh) {
          this.checkLoginState();
        }
      }
      // 刷新完成后清除标记
      uni.removeStorageSync('needsRefresh');
      // 重置标记
      this.isReturningFromDetail = false;
    },
    methods: {
      // 🌟 1. 滚动事件处理器：实时记录滚动值
      handleScroll(e) {
        // e.detail.scrollTop 即为当前的滚动距离
        this.lastScrollTop = e.detail.scrollTop;
      },
      decodeInterests(interestsValue) {
        if (typeof interestsValue !== 'number' || interestsValue <= 0) {
          return [];
        }

        const tags = [];
        // 遍历所有可能的标签
        for (const tag of this.interestTags) {
          // 使用位运算判断 (interestsValue & 2^n) === 2^n
          // tag.powerOfTwo 就是 2^n
          if ((interestsValue & tag.powerOfTwo) === tag.powerOfTwo) {
            tags.push(tag.name);
          }
        }
        return tags;
      },
      resetPagination() {
        // this.posts = [];
        this.currentPage = 1;
        this.isNoMore = false;
        this.isLoading = false;
      },
      uptoSwiper(item) {
        if (item.id) {
          uni.navigateTo({
            url: `/pages/detail/bannerDetail?id=${item.id}&type=banner`
          });
          // checkLogin(() => {
          //   uni.navigateTo({
          //     url: `/pages/detail/bannerDetail?id=${item.id}&type=banner`
          //   });
          // });
        }
      },
      async getBannerList() {
        // 🌟 1. 请求开始：设置加载中
        this.isBannerLoading = true;
        try {
          // 🌟 核心：调用接口不传 start 和 count，获取全部数据
          const {
            data
          } = await getPushList({}, 'POST', null, null, true);

          // 拼接域名
          const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
            'https://api.dazipal.cn/dazipal'

          // 🌟 1. 筛选轮播图数据 (pushStatus === 256)
          const rawBanners = data.filter(item => item.pushStatus === 256) || [];

          // 🌟 2. 格式化轮播图数据
          const processedBanners = rawBanners
            .filter(item => item.imagePath) // 确保有图片路径
            .map(item => ({
              id: item.id,
              src: env + item.imagePath // 拼接完整的图片 URL
            }));

          this.bannerList = processedBanners;
          // console.log('Processed Banners:', processedBanners.length);
        } catch (error) {
          // console.error('获取 Banner 列表失败', error);
        } finally {
          // 🌟 2. 请求结束：设置加载完成
          this.isBannerLoading = false;
        }
      },
      async getPushList(isInitialLoad = false) {
        if (isInitialLoad) {
          this.currentPage = 1;
          this.isNoMore = false;
          this.posts = [];
          this.getBannerList();
        }

        if (this.isLoading && !isInitialLoad) return;
        if (this.isNoMore && !isInitialLoad) return;

        this.isLoading = true;

        const start = (this.currentPage - 1) * this.pageSize;
        const count = this.pageSize;
        this.isLoggedIn = !!getToken();
        try {
          const {
            data
          } = await getPushList({
            start,
            count
          });
          const originalDataLength = data ? data.length : 0;
          const env = 'https://api.dazipal.cn/dazipal';

          // 1. 只过滤掉 Banner (256)，保留所有其他内容包括 mediaSafeStatus === -1
          const rawPosts = data ? data.filter(item => {
            // 只过滤掉 Banner
            if (item.pushStatus && item.pushStatus === 256) return false;
            return true;
          }) : [];

          // 2. 格式化
          const processedPosts = rawPosts.map(post => ({
            id: post.id,
            title: post.pushTitle,
            date: new Date(post.pushTime * 1000).toLocaleDateString(),
            location: post.pushArea + (post.pushAddress ? ' · ' + post.pushAddress : ''),
            text: post.pushContent,
            tag: this.decodeInterests(post.interests),
            // 🌟 修改: 只有审核通过才显示图片
            url: (post.mediaSafeStatus === 1 && post.imagePath) ? env + post.imagePath : '',
            mediaSafeStatus: post.mediaSafeStatus || 0, // 🌟 保存审核状态
            bookmark: post.bookmarked || false,
          }));
          // --- 未登录截断逻辑 ---
          if (!this.isLoggedIn) {
            this.posts = processedPosts.slice(0, 5); // 强制只取前5条
            this.isNoMore = false; // 依然显示“登录后查看更多”，不显示“到底了”
            this.isLoading = false;
            return;
          }
          // 3. 追加数据
          this.posts = this.posts.concat(processedPosts);

          // 4. 判断是否还有更多 (后端是否还有货)
          if (originalDataLength < this.pageSize) {
            this.isNoMore = true;
          } else {
            this.currentPage++;
            this.isNoMore = false;
            const isTooFew = isInitialLoad && this.posts.length < 3;
            const isEmpty = processedPosts.length === 0;
            if ((isEmpty || isTooFew) && !this.isNoMore) {
              console.log(`数据量不足(${this.posts.length}条)，自动请求下一页...`);
              this.isLoading = false; // 释放锁
              // 注意：此处递归调用时 isInitialLoad 必须设为 false，否则会死循环清空数据
              return await this.getPushList(false);
            }
          }
          this.handleScrollRecovery();
        } catch (error) {
          console.error('获取列表失败:', error);
        } finally {
          this.isLoading = false;
        }
      },
      // 将滚动恢复逻辑抽离，保持 getPushList 清晰
      handleScrollRecovery() {
        const savedScrollTop = uni.getStorageSync('homeScrollTop');
        if (savedScrollTop > 0) {
          this.$nextTick(() => {
            this.scrollTopValue = 0;
            this.$nextTick(() => {
              this.scrollTopValue = savedScrollTop;
              uni.removeStorageSync('homeScrollTop');
            });
          });
        }
      },
      // 🌟 加载更多数据的方法
      loadMorePosts() {
        if (!this.isLoggedIn) {
          uni.navigateTo({
            url: '/pages/login/index'
          });
          return;
        }
        if (this.isLoading || this.isNoMore) return;
        this.getPushList();
      },
      checkLoginState() {
        uni.login({
          provider: 'weixin',
          success: (res) => {
            const code = res.code
            this.authLogin(code)
          },
          fail: () => {
            uni.showToast({
              title: '获取登录码失败',
              icon: 'none'
            })
          }
        })
      },
      async authLogin(code) {
        try {
          const {
            data
          } = await authLogin({
            code
          })
          if (data) {
            setToken(data.token)
            setUserInfo(data);
            // 🌟 核心优化：登录成功后，再调用列表加载方法
            this.resetPagination(); // 重置分页
            this.getPushList(true); // 加载列表数据
          }
        } catch (error) {
          console.error('自动登录失败，跳过列表加载:', error);
          // 登录失败，可能不需要返回，让用户保持在主页，但无法看到需要认证的数据
        }
      },
      uptoGrid(item, type) {
        if (!item && !type) {
          uni.navigateTo({
            url: `/pages/detail/index`
          })
          // checkLogin(() => {
          //   uni.navigateTo({
          //     url: `/pages/detail/index`
          //   })
          // });
        } else {
          uni.navigateTo({
            url: `/pages/detail/index?title=${item.title}&type=${type}`
          })
          // checkLogin(() => {
          //   uni.navigateTo({
          //     url: `/pages/detail/index?title=${item.title}&type=${type}`
          //   })
          // });
        }
      },
      uptoDetail(item) {
        // 🌟 1. 跳转前：保存当前的滚动位置 (保留不变)
        uni.setStorageSync('homeScrollTop', this.lastScrollTop);
        // 🌟 2. 设置返回标志 (保留不变)
        this.isReturningFromDetail = true;
        uni.navigateTo({
          url: `/pages/detail/detailComponent?pushId=${item.id}`
        })
        // checkLogin(() => {
        //   uni.navigateTo({
        //     url: `/pages/detail/detailComponent?pushId=${item.id}`
        //   })
        // });
      },
      // 🌟 3. 恢复滚动位置的核心逻辑
      restoreScrollPosition() {
        const savedScrollTop = uni.getStorageSync('homeScrollTop');

        if (savedScrollTop > 0) {
          // 🌟 标记：确认是从详情页返回，用于 onShow 逻辑判断
          this.isReturningFromDetail = true;
          // 1. 如果当前不需要刷新 (即 onShow 不会调用 getPushList(true))，则立即恢复滚动
          if (!uni.getStorageSync('needsRefresh')) {
            this.scrollTopValue = 0;
            this.$nextTick(() => {
              this.scrollTopValue = savedScrollTop;
              uni.removeStorageSync('homeScrollTop');
            });
          }
        }
      },
      async toggleCollect(item, index) {
        checkLogin(async () => {
          // 检查防止重复点击
          if (item.isToggling) return;

          // 获取当前状态和 ID
          const pushId = item.id;
          const isCollected = item.bookmark; // 当前收藏状态 (true: 已收藏, false: 未收藏)

          // 确定本次操作的目标（收藏或取消收藏）
          const isAdding = !isCollected;
          const successTitle = isAdding ? '收藏成功' : '已取消收藏';
          const failTitle = isAdding ? '收藏失败，请重试' : '取消失败，请重试';

          // 1. 乐观更新（立即修改本地状态，提升体验）
          this.$set(this.posts[index], 'isToggling', true);
          this.$set(this.posts[index], 'bookmark', isAdding); // 切换到目标状态

          try {
            // 2. 调用对应的接口
            if (isAdding) {
              // 当前未收藏，调用收藏接口
              await addBookMark({
                pushId: pushId
              });
            } else {
              // 当前已收藏，调用取消收藏接口
              await cancelBookMark({
                pushId: pushId
              });
            }

            // 3. 接口成功，显示成功提示
            uni.showToast({
              title: successTitle,
              icon: 'success',
              duration: 1000
            });

          } catch (error) {
            console.error('收藏操作失败', error);
            uni.showToast({
              title: failTitle,
              icon: 'none'
            });

            // 4. 接口失败，回滚本地状态
            this.$set(this.posts[index], 'bookmark', isCollected); // 恢复到操作前的状态
          } finally {
            // 5. 无论成功失败，都清除临时状态
            this.$set(this.posts[index], 'isToggling', false);
          }
        })
      }
    }
  }
</script>

<style lang="less" scoped>
  @primary-color: #ff6a6a; // DaziPal主题色接近色
  @text-color-primary: #000;
  @text-color-secondary: #999;
  @border-color: #eee;
  @bg-light: #f5f5f5;

  .container {
    padding-bottom: 30rpx;
    /* 底部留白，避免和tabbar重叠 */
    background-color: #f8f9fb;
  }

  /* 主内容区域 - 核心修改在这里 */
  .main-content-area {
    position: absolute;
    left: 0;
    right: 0;
    -webkit-overflow-scrolling: touch;
    background-color: #f8fafc;
  }

  /* --- 1. 顶部轮播图/广告位 --- */
  .banner-area {
    padding: 60rpx 30rpx 50rpx 30rpx;
  }

  .swiper-banner {
    height: 382rpx;
    /* 高度可以根据实际需要调整 */
    border-radius: 30rpx;
    overflow: hidden;
  }

  .banner-skeleton {
    /* 🌟 关键：高度必须和轮播图一致 */
    height: 382rpx;
    width: 100%;
    background-color: #f2f2f2;
    /* 浅灰色背景作为骨架 */
    /* 可以添加一些骨架屏动画效果，如渐变/闪烁 */
  }

  /* 🌟 新增：轮播图占位符样式 */
  .banner-placeholder {
    height: 382rpx;
    /* 保持和轮播图区域一致的高度 */
    background-color: #ffefe8;
    /* 使用搜索框的浅粉色背景，保持风格统一 */
    border-radius: 30rpx;
    display: flex;
    flex-direction: column;
    justify-content: center;
    /* 垂直居中 */
    align-items: center;
    /* 水平居中 */
    text-align: center;
  }

  .image-reviewing {
    position: relative;
    width: 100%;
    height: 100%;

    .placeholder-bg {
      width: 100%;
      height: 100%;
      opacity: 0.3;
    }

    .reviewing-mask {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: rgba(0, 0, 0, 0.3);

      .reviewing-text {
        color: #fff;
        font-size: 24rpx;
        padding: 10rpx 20rpx;
        background-color: rgba(0, 0, 0, 0.5);
        border-radius: 8rpx;
      }
    }
  }

  // 🌟 违规图片状态样式
  .image-violation {
    position: relative;
    width: 100%;
    height: 100%;

    .placeholder-bg {
      width: 100%;
      height: 100%;
      opacity: 0.2;
    }

    .violation-mask {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background-color: rgba(255, 0, 0, 0.1);

      .warning-icon {
        width: 60rpx;
        height: 60rpx;
        margin-bottom: 10rpx;
      }

      .violation-text {
        color: #ff4444;
        font-size: 24rpx;
        font-weight: bold;
        padding: 10rpx 20rpx;
        background-color: rgba(255, 255, 255, 0.9);
        border-radius: 8rpx;
        border: 2rpx solid #ff4444;
      }
    }
  }

  .placeholder-image {
    width: 200rpx;
    /* 调整图片大小 */
    height: auto;
    margin-bottom: 10rpx;
  }

  .placeholder-text {
    font-size: 28rpx;
    margin-top: 10rpx;
  }

  .banner-image {
    width: 100%;
    height: 100%;
    border-radius: 30rpx;
  }

  /* 修改轮播图的小圆点样式 */
  .swiper-dot {
    background-color: rgba(255, 255, 255, 0.7);
    /* 小圆点颜色 */
  }

  .swiper-dot-active {
    background-color: #1D1B20;
    /* 激活状态的小圆点颜色 */
  }

  /* --- 2. 功能九宫格/服务入口 --- */
  .service-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-around;
    padding: 20rpx 0;
  }

  .grid-item {
    width: calc(100% / 3 - 40rpx);
    /* 每行3个，留出间距 */
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 30rpx;
  }

  .icon-placeholder {
    width: 124rpx;
    height: 124rpx;
    border-radius: 20rpx;
    margin-bottom: 10rpx;
    overflow: hidden;

    .grid-image {
      width: 100%;
      height: 100%;
    }
  }

  .item-text {
    font-size: 28rpx;
    color: @text-color-primary;
  }

  /* --- 3. 热门地区 --- */
  .hot-areas-section {
    padding: 30rpx 30rpx 0;
  }

  .section-title {
    font-size: 38rpx;
    font-weight: bold;
    color: #000;
    display: block;
  }

  .area-list {
    display: flex;
    flex-wrap: wrap;
    /* 不允许换行 */
    justify-content: space-between;
    /* 自动填充空白区域，保持均匀分布 */
  }

  .area-item {
    width: calc(33.33% - 20rpx);
    /* 每个项目宽度为33.33%，扣除间距 */
    height: 154rpx;
    border-radius: 30rpx;
    margin-bottom: 30rpx;
    overflow: hidden;
    position: relative;
    /* 父元素必须是相对定位 */
  }

  .area-bg-placeholder {
    width: 100%;
    height: 100%;
    /* 移除这里的 opacity: 0.8; 避免影响图片本身，我们将 opacity 给遮罩 */
    position: relative;
    /* 确保伪元素可以相对于它定位 */

    .area-image {
      width: 100%;
      height: 100%;
    }

    /* 🌟 添加黑色半透明遮罩 */
    &::before {
      content: '';
      /* 伪元素内容必须设置 */
      position: absolute;
      /* 绝对定位覆盖整个区域 */
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: #000;
      /* 黑色背景 */
      opacity: 0.4;
      /* 调整透明度，0.35-0.5 之间通常效果较好 */
      z-index: 1;
      /* 确保它在图片之上 */
    }
  }

  .area-name {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100%;
    color: #fff;
    font-size: 28rpx;
    text-align: center;
    z-index: 2;
    text-shadow: 1rpx 1rpx 2rpx rgba(0, 0, 0, 0.5);
  }

  /* --- 4. 帖子探索/内容列表 --- */
  .explore-section {
    padding: 50rpx 30rpx 30rpx 30rpx;
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30rpx;
  }

  .more-icon-placeholder {
    width: 40rpx;
    height: 40rpx;

    .back {
      width: 100%;
      height: 100%;
    }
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
  }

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
    overflow: hidden;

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
    margin: 24rpx 0 24rpx;
  }

  .tags {
    display: flex;
    align-items: center;
    justify-content: space-between;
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
    // width: 124rpx;
    height: 44rpx;
    border-radius: 30rpx;
    line-height: 44rpx;
    margin-bottom: 10rpx;
    text-align: center;
    margin-right: 10rpx;
  }

  .collect {
    width: 66rpx;
    height: 66rpx;
  }

  .tag-secondary {
    background-color: #f0e6f7;
    /* 医美标签背景色 */
    color: #c073f0;
    /* 医美标签文字色 */
  }

  /* 查看更多 */
  .load-more {
    width: 100%;
    display: flex;
    justify-content: center;
    margin: 60rpx 0;
    height: 108rpx;
  }

  .load-more-text {
    display: flex;
    justify-content: center;
    align-items: center;
    background-color: #fff;
    width: 100%;
    color: #1D1B20;
    font-size: 28rpx;
    padding: 10rpx 40rpx;
    border: 2rpx solid #CAC4D0;
    border-radius: 30rpx;
    transition: background-color 0.5s, transform 0.3s;
    cursor: pointer;
    /* 手指状光标，表示可点击 */
  }

  /* 点击时的背景色变更和缩放效果 */
  .load-more-text:active {
    border-radius: 30rpx;
    background-color: #f5f5f5;
    /* 点击时变为浅灰色 */
    transform: scale(0.98);
    /* 按下时稍微缩小，产生按下的反馈 */
  }
</style>