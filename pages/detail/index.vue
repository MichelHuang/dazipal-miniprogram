<template>
  <view class="container">
    <NavSubBar :height="`${globalData.navBarHeight}`" :title="title" :type="currentTab" />
    <view class="main-content-area" :style="{
      bottom: tabBarHeightPx + 'px',
      top: globalData.navBarHeight + 'px'
    }">
      <view class="banner-area" v-if="title && type">
        <swiper class="swiper-banner" indicator-dots="true" autoplay="true" interval="3000" circular="true"
          v-if="bannerList.length > 0">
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
      <view class="search-bar-content">
        <view class="search-bar">
          <input class="search-input" type="text" placeholder="搜索" :value="searchValue" @input="onSearchInput" />
          <van-icon class="search-icon" name="search" custom-style="font-weight: 700;" />
        </view>
        <view class="filter">
          <image src="/static/icon/filter.svg" @click="showFilter()" mode=""></image>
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
      <view class="load-final-part">
        <view class="load-more">
          <text class="load-more-text" @click="loadMorePosts">
            <template v-if="isLoading">
              正在加载...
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
    </view>
    <filter-dialog :show.sync="showFilterDialog" @close="showFilterDialog = false" @save-filter="handleFilterSave"
      :interest-data="interestTags" :bottom="tabBarHeightPx"></filter-dialog>
    <CustomTabBar :currentTab="currentTab" ref="customTabBar" />
  </view>
</template>

<script>
  import CustomTabBar from '../tabbar/CustomTabBar.vue'
  import NavSubBar from '../navbar/navSubBar.vue'
  import FilterDialog from './filterDialog.vue'
  import {
    decodeInterests,
    formatPushDateTime
  } from '../../utils/method.js'
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import {
    getPushList,
    addBookMark,
    cancelBookMark
  } from '../../api/push.js'
  export default {
    mixins: [tabbarMixin],
    components: {
      CustomTabBar,
      NavSubBar,
      FilterDialog
    },
    data() {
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
      return {
        title: '',
        searchValue: '',
        type: '',
        bannerList: [],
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
        // 🌟 新增状态：是否正在加载
        isLoading: false,
        // 🌟 新增常量：用于生成新数据的模板
        basePostData: basePostData,
        currentTab: '/pages/index/HomeComponent',
        showFilterDialog: false, // 控制弹窗显示/隐藏
        interestTags: [{
            name: '咖啡店',
            active: false,
            value: 0
          },
          {
            name: 'K-Pop',
            active: false,
            value: 1
          },
          {
            name: '拍照',
            active: false,
            value: 2
          },
          {
            name: '逛街',
            active: false,
            value: 3
          },
          {
            name: '美术馆',
            active: false,
            value: 4
          },
          {
            name: '景点',
            active: false,
            value: 5
          },
          {
            name: '爬山',
            active: false,
            value: 6
          },
          {
            name: '医美',
            active: false,
            value: 7
          },
          {
            name: '演唱会',
            active: false,
            value: 8
          },
          {
            name: '打卡',
            active: false,
            value: 9
          },
          {
            name: '拼房',
            active: false,
            value: 10
          },
          {
            name: '拼车',
            active: false,
            value: 11
          },
          {
            name: '约饭',
            active: false,
            value: 12
          },
          {
            name: '追星',
            active: false,
            value: 13
          },
          {
            name: '团签',
            active: false,
            value: 14
          },
          {
            name: '其它',
            active: false,
            value: 15
          }
        ],
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        tabBarHeightPx: 0,
        // 🌟 核心新增/修改
        posts: [], // 最终渲染的帖子数据
        allPosts: [], // 接口返回的所有帖子数据（为了模拟方便，实际分页接口可能不需要这个）
        currentPage: 1, // 当前页码
        pageSize: 5, // 每页加载数量
        isNoMore: false, // 是否已经到底
        isToggling: false,
        // 🌟 新增：用于防抖的定时器 ID
        searchTimer: null,
        // 🌟 新增：搜索的防抖延迟时间 (毫秒)
        DEBOUNCE_DELAY: 300,
        // 🌟 存储当前的筛选参数 (用于 getPushList)
        filterParams: {},
        // 🌟 存储当前的排序方式 (用于前端排序)
        currentSort: 'new', // 默认从新到老
      }
    },
    onLoad(options) {
      // console.log('options', options)
      this.title = options.title || '搭子探索'
      this.type = options.type
      this.getInitLogoHeight() // 自适应导航栏logo高度
      this.getTabBarHeight()
      this.getPushList(true)
    },
    onShow() {

    },
    watch: {
      type: {
        handler(newVal) {
          // console.log(newVal);
        },
        deep: true,
        immediate: true
      }
    },
    methods: {
      goBack() {
        uni.reLaunch({
          url: '/pages/index/HomeComponent'
        })
        const pages = getCurrentPages();
        // 如果页面栈大于1，说明可以正常返回
        if (pages.length > 1) {
          uni.navigateBack({
            delta: 1 // 确保只返回一层
          })
        } else {
          // 页面栈只有当前页面，说明是从外部（例如分享、扫码）直接进入的
          // 此时应该重定向到 TabBar 首页，避免用户无路可退
          uni.reLaunch({
            url: '/pages/index/HomeComponent'
          })
        }
      },
      uptoSwiper(item) {
        if (item.id) {
          uni.navigateTo({
            url: `/pages/detail/bannerDetail?id=${item.id}`
          });
        }
      },
      onSearchInput(e) {
        this.searchValue = e.detail.value; // 实时更新输入框的值

        // 1. 清除上一次的定时器
        if (this.searchTimer) {
          clearTimeout(this.searchTimer);
        }

        // 2. 设置新的定时器
        this.searchTimer = setTimeout(() => {
          // 只有当输入值长度大于等于 1 时才进行搜索
          if (this.searchValue.length >= 1) {
            this.startSearch();
          } else if (this.searchValue === '') {
            // 如果清空了，也触发一次查询，以恢复列表
            this.startSearch();
          }
        }, this.DEBOUNCE_DELAY);
      },
      showFilter() {
        // 1. 重置筛选参数：将之前保存的筛选参数清空，确保查询时不会带上旧参数
        this.filterParams = {};
        this.currentSort = 'new';

        // 2. 将搜索栏也清空，以确保点击筛选时，当前列表状态是完全无筛选、无搜索的状态。
        this.searchValue = '';

        // 3. 重置分页状态，用空参数重新加载列表 (可选，取决于产品需求)
        // 推荐：如果打开筛选就意味着要从头开始看，则执行查询。
        this.currentPage = 1;
        this.isNoMore = false;
        this.getPushList(true);

        // 4. 显示弹窗
        this.showFilterDialog = true;
      },
      // 🌟 新增：执行搜索的核心逻辑
      startSearch() {
        // 每次新的搜索，都重置分页状态，从第一页开始查
        this.currentPage = 1;
        this.isNoMore = false;
        this.getPushList(true); // true 表示首次/刷新加载
      },
      async getBannerList() {
        try {
          // 🌟 核心：调用接口不传 start 和 count，获取全部数据
          const {
            data
          } = await getPushList({
            // 区域筛选 (如果 type 是 region)
            pushArea: this.type === 'region' ? this.title : undefined,
            // 核心修正：当 type 是 'interest' 时，计算并传递 interests 的位掩码值
            interests: this.type === 'interest' ? this.getInterestBitmask(this.title) : undefined,
          });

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
        }
      },
      async getPushList(isInitialLoad = false) {

        // 🌟 1. 核心逻辑判断：是否禁用分页（即请求全部数据）
        const disablePagination = ['new', 'old'].includes(this.currentSort);

        // 1. 状态检查，防止重复请求或到达底部
        if (this.isLoading && !isInitialLoad) return;

        // 只有在启用正常分页时，isNoMore 才阻止加载更多
        if (this.isNoMore && !isInitialLoad && !disablePagination) return;
        // 🌟 【关键步骤】首次加载时，调用专门的 Banner 获取方法
        this.getBannerList();
        this.isLoading = true;

        // 2. 确定分页参数 (仅在需要分页时使用)
        const start = (this.currentPage - 1) * this.pageSize;
        const count = this.pageSize;

        // 3. 构造请求参数
        // 合并：默认区域筛选、搜索栏的 pushTitle、筛选弹窗的参数 (interests, pushAddress, pushContent, beginTime, endTime)
        const requestParams = {
          // 区域筛选 (如果 type 是 region)
          pushArea: this.type === 'region' ? this.title : undefined,
          // 核心修正：当 type 是 'interest' 时，计算并传递 interests 的位掩码值
          interests: this.type === 'interest' ? this.getInterestBitmask(this.title) : undefined,
          // 搜索栏的 pushTitle
          pushTitle: this.searchValue.trim() || undefined,
          // 筛选弹窗传递的参数
          ...this.filterParams,
        };

        // 🌟 核心修改：如果不是全量加载模式，才添加分页参数
        if (!disablePagination) {
          requestParams.start = start;
          requestParams.count = count;
        }

        // 过滤掉值为 undefined 的参数 (确保只传递有效参数给接口)
        Object.keys(requestParams).forEach(key => {
          if (requestParams[key] === undefined) {
            delete requestParams[key];
          }
        });

        // console.log('📦 getPushList 请求参数:', requestParams);

        try {
          // 4. 发起接口调用
          const {
            data
          } = await getPushList(requestParams);
          const rawPosts = data.filter(item => !item.pushStatus || item.pushStatus !== 256) || []

          // 5. 前端排序 (如果接口不支持 sort)
          let postsToSort = rawPosts;

          if (postsToSort.length > 0) {
            postsToSort.sort((a, b) => {
              const timeA = a.createTime * 1000;
              const timeB = b.createTime * 1000;

              if (this.currentSort === 'new') {
                return timeB - timeA;
              } else {
                return timeA - timeB;
              }
            });
          }

          // 6. 数据格式化和处理
          const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
            'https://api.dazipal.cn/dazipal'

          const processedPosts = postsToSort.map(post => {
            const tags = decodeInterests(post.interests);
            const defaultBookmarkStatus = post.bookmarked || false;

            // 🌟 新增：获取图片审核状态
            const mediaSafeStatus = post.mediaSafeStatus || 0;

            return {
              id: post.id,
              title: post.pushTitle,
              date: new Date(post.pushTime * 1000).toLocaleDateString(),
              location: post.pushArea + (post.pushAddress ? ' · ' + post.pushAddress : ''),
              text: post.pushContent,
              tag: tags,
              // 🌟 修改：只有审核通过 (mediaSafeStatus === 1) 才显示真实图片路径
              url: (mediaSafeStatus === 1 && post.imagePath) ? env + post.imagePath : '',
              mediaSafeStatus: mediaSafeStatus, // 🌟 新增：保存审核状态
              bookmark: defaultBookmarkStatus,
              isCollected: false,
            };
          });


          // 7. 更新数据和分页状态
          if (isInitialLoad) {
            // 首次加载或刷新，替换数据
            this.posts = processedPosts;
            // 如果搜索/筛选结果为空，设置到底
            if (processedPosts.length === 0) {
              this.isNoMore = true;
            }
          } else {
            // 加载更多，追加数据
            this.posts = this.posts.concat(processedPosts);
          }

          // 🌟 8. 核心修改：更新分页信息
          if (disablePagination) {
            // 如果是全量加载模式（选择了新到老/老到新），则直接标记为已到底
            this.isNoMore = true;
          } else {
            // 正常分页逻辑
            if (processedPosts.length < this.pageSize) {
              this.isNoMore = true;
            } else {
              this.currentPage++;
            }
          }

        } catch (error) {
          console.error('获取 Push 列表失败', error);
          uni.showToast({
            title: '加载失败',
            icon: 'none'
          });
        } finally {
          this.isLoading = false;
        }
      },
      getInterestBitmask(title) {
        if (!title) return undefined;

        // 1. 查找对应的兴趣对象
        const interest = this.interestTags.find(tag => tag.name === title);

        if (interest && interest.value !== undefined) {
          // 2. 将 value (位索引) 换算成 Bitmask (2^value 或 1 << value)
          // 使用位移运算符 (1 << value) 更高效
          return 1 << interest.value;
        }

        // 如果没找到或 value 无效，则返回 undefined
        return undefined;
      },
      // 🌟 加载更多数据的方法
      loadMorePosts() {
        if (this.isLoading || this.isNoMore) {
          return; // 防止重复点击或已加载完毕
        }
        // 调用统一的加载方法
        this.getPushList();
      },
      uptoDetail(item) {
        uni.navigateTo({
          url: `/pages/detail/detailComponent?pushId=${item.id}`
        })
      },
      getMonthTimestamps(yearMonthStr) {
        if (!yearMonthStr || typeof yearMonthStr !== 'string') {
          return null;
        }

        const [year, month] = yearMonthStr.split('-');

        // 1. 计算月初 (beginTime)
        // 注意：月份在 Date 对象中是 0-11，所以需要减 1
        const startDate = new Date(year, month - 1, 1, 0, 0, 0);
        const beginTime = Math.floor(startDate.getTime() / 1000);

        // 2. 计算月末 (endTime)
        // 通过将月份设置为下一个月（month），并将日期设置为 0，Date对象会自动回退到上一个月的最后一天。
        const endDate = new Date(year, month, 0, 23, 59, 59);
        const endTime = Math.floor(endDate.getTime() / 1000);

        // 检查日期是否有效，避免 NaN
        if (isNaN(beginTime) || isNaN(endTime)) {
          console.error('日期解析失败:', yearMonthStr);
          return null;
        }

        return {
          beginTime,
          endTime
        };
      },
      handleFilterSave(formData) {
        this.showFilterDialog = false;

        // 1. 初始化查询参数对象
        let params = {};

        // 2. 处理 interest 字段 (interests)
        // 兴趣值大于 0 才传递
        if (formData.interests && formData.interests > 0) {
          params.interests = formData.interests;
        }

        // 3. 处理位置 (pushAddress)
        if (formData.pushAddress && formData.pushAddress.trim()) {
          params.pushAddress = formData.pushAddress.trim();
        }

        // 4. 处理关键词 (pushContent)
        // 接口需要的是 pushContent 字段
        if (formData.keywords && formData.keywords.trim()) {
          params.pushContent = formData.keywords.trim();
        }

        // 5. 处理日期 (filterMonth -> beginTime, endTime)
        if (formData.filterMonth) {
          const timeRange = this.getMonthTimestamps(formData.filterMonth);
          if (timeRange) {
            params.beginTime = timeRange.beginTime; // 最小 pushTime 值
            params.endTime = timeRange.endTime; // 最大 pushTime 值
          }
        }

        // 6. 存储排序状态 (接口不支持，前端处理)
        this.currentSort = formData.sort || 'new'; // 存储 new 或 old

        // 7. 存储最终的查询参数
        this.filterParams = params;

        // console.log('✅ 最终查询参数 (不含分页):', this.filterParams);

        // 8. 重置分页并执行搜索
        this.currentPage = 1;
        this.isNoMore = false;
        this.getPushList(true); // true 表示首次加载
      },
      async toggleCollect(item, index) {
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

  .main-content-area {
    position: absolute;
    left: 0;
    right: 0;
    overflow-y: auto;
    background-color: #f8fafc;
    -webkit-overflow-scrolling: touch;
  }

  /* --- 1. 顶部轮播图/广告位 --- */
  .banner-area {
    padding: 60rpx 30rpx 0 30rpx;
    height: 382rpx;
    /* 高度可以根据实际需要调整 */
    border-radius: 30rpx;
    overflow: hidden;

    .swiper-banner {
      height: 382rpx;
      /* 高度可以根据实际需要调整 */
      border-radius: 30rpx;
      overflow: hidden;
    }

    .banner-image {
      width: 100%;
      height: 100%;
      border-radius: 30rpx;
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
  }

  .search-bar-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    /* 确保搜索框和过滤图标垂直居中 */
    padding: 50rpx 30rpx 0;
    /* 添加左右内边距，保持和内容区一致 */

    .search-bar {
      flex: 1;
      /* 占据剩余空间 */
      height: 64rpx;
      /* 搜索框高度 */
      background-color: #ffefe8;
      /* 浅粉色背景 */
      border-radius: 40rpx;
      /* 实现大圆角 */

      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 30rpx 0 40rpx;
      /* 搜索框内部的左右内边距 */
      margin-right: 20rpx;
      /* 与右侧筛选图标的间距 */

      .search-input {
        flex: 1;
        /* 输入框占据大部分空间 */
        height: 100%;
        font-size: 28rpx;
        color: #333;

        // 占位符样式（部分环境可能需要单独处理）
        &::placeholder {
          color: #a09797;
          /* 占位符文字颜色 */
        }
      }

      ::v-deep .search-icon {
        width: 40rpx;
        /* 搜索图标大小 */
        height: 40rpx;
        margin-left: 20rpx;
        font-size: 34rpx;
        font-weight: bold;
      }
    }

    .filter {
      /* 🌟 容器设为圆圈的尺寸和形状 */
      width: 64rpx;
      height: 64rpx;
      border-radius: 50%;
      /* 关键：设置为 50% 实现圆形 */
      background-color: #fff;
      /* 如果需要白色背景圆圈 */
      border: 2rpx solid #ff6b6b;
      /* 如果需要浅色边框 */
      /* 🌟 弹性布局，用于将图标居中 */
      display: flex;
      justify-content: center;
      /* 水平居中 */
      align-items: center;
      /* 垂直居中 */

      image {
        /* 调整图片尺寸，使其小于父容器，留出边距 */
        width: 32rpx;
        height: 32rpx;
      }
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
    margin: 40rpx 30rpx;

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

    // 审核中状态样式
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

    // 违规图片状态样式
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

        .warning-icon-wrapper {
          margin-bottom: 10rpx;

          .warning-icon-css {
            font-size: 48rpx;
          }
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
      height: 44rpx;
      border-radius: 30rpx;
      line-height: 44rpx;
      text-align: center;
      margin-right: 10rpx;
      margin-bottom: 14rpx;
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

  .load-final-part {
    margin: 60rpx 0;
    padding: 0 30rpx 100rpx;
  }

  /* 查看更多 */
  .load-more {
    width: 100%;
    display: flex;
    justify-content: center;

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
    border: 1rpx solid #CAC4D0;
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