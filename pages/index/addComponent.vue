<template>
  <view class="container">
    <navSubBar :height="`${globalData.navBarHeight}`" :type="type"></navSubBar>
    <view class="main-content-area" :style="{
      top: globalData.navBarHeight + 'px',
      bottom: '1px'
    }">
      <view class="form-container">
        <view class="form-item">
          <text class="label">图片</text>
          <view class="image-upload-area" @click="chooseImage">
            <image v-if="imageUrl" :src="imageUrl" mode="aspectFill" class="uploaded-image"></image>

            <view v-else class="upload-placeholder">
              <text>上传图片</text>
            </view>
          </view>
        </view>

        <view class="form-item">
          <text class="label">标题</text>
          <input class="title-input" type="text" placeholder="弘大Nodeul咖啡馆探店" v-model="title" />
        </view>
        <view class="form-item">
          <text class="label">活动详情</text>
          <!-- 咖啡搭子招募中！口味相近更聊得来~ 宏大一家新开的咖啡馆有超美露台！👉 推荐单品：云朵拿铁 -->
          <textarea class="paragraph-input" v-model="mainText" auto-height :style="{
              borderColor: validationErrors.mainText ? '#ff0000' : '#e5e5e5'
            }" />
        </view>
        <view class="form-item date-time-group">
          <view class="date-time-col">
            <text class="label">日期</text>
            <view class="picker-container">
              <picker mode="date" :value="date" @change="bindDateChange">
                <view class="picker-input">{{ date }}</view>
              </picker>
            </view>
          </view>
          <view class="date-time-col">
            <text class="label">时间</text>
            <view class="picker-container time-picker-container" :style="{
              borderColor: validationErrors.time ? '#ff0000' : '#e5e5e5',
              boxShadow: validationErrors.time ? '0 0 12rpx rgba(255, 0, 0, 0.8)' : 'none' 
            }">
              <picker @change="bindTimeChange" :value="timeIndex" :range="timeRange">
                <view class="picker-input">
                  {{ time || '活动时间 (可选)' }}
                  <van-icon class="dropdown-arrow" name="arrow-down" />
                </view>
              </picker>
            </view>
          </view>
        </view>

        <view class="form-item">
          <text class="label">活动类型</text>
          <view class="interest-tags-container">
            <view v-for="tag in interestTags" :key="tag.name" :class="['interest-tag', { 'active': tag.active }]"
              @click="toggleTag(tag.name)">
              {{ tag.name }}
            </view>
          </view>
        </view>

        <view class="form-item">
          <text class="label">活动地点</text>
          <input class="address-input" type="text" placeholder="123 Hongdae-ro" v-model="address" :style="{
          borderColor: validationErrors.address ? '#ff0000' : '#e5e5e5'
        }" />
        </view>

        <view class="form-item">
          <text class="label">地区</text>
          <!-- <input class="address-input" type="text" placeholder="首尔" v-model="region" /> -->
          <picker @change="bindregionChange" :value="regionIndex" :range="regionRange">
            <view class="address-input" :style="{
              borderColor: validationErrors.region ? '#ff0000' : '#e5e5e5',
              boxShadow: validationErrors.region ? '0 0 12rpx rgba(255, 0, 0, 0.8)' : 'none' 
            }">
              <view class="" :style="{
                color: !region ? '#ccc' : unset
              }">
                {{ region || '请选择地区' }}
              </view>
              <van-icon class="dropdown-arrow" name="arrow-down" />
            </view>
          </picker>
        </view>

        <view class="form-item" v-if="isAdmin">
          <text class="label">指定用户</text>
          <view class="search-container">
            <input class="title-input" type="text" placeholder="请搜索用户名" v-model="searchKeyword"
              @input="handleSearchInput" @focus="handleSearchInput"
              :style="{ borderColor: validationErrors.ownerId ? '#ff0000' : '#e5e5e5' }" />
            <scroll-view scroll-y="true" class="search-suggestions" v-if="showSuggestions && filteredUsers.length > 0">
              <view class="suggestion-item" v-for="user in filteredUsers" :key="user.id" @click="selectUser(user)">
                <text class="user-name">{{ user.nickname }}</text>
                <text class="user-id">ID: {{ user.id }}</text>
              </view>
            </scroll-view>
          </view>
        </view>

        <view class="button-group">
          <button @click="goBack" class="uni-button cancel-button">取消</button>
          <button @click="handleSubmit" class="uni-button post-button">
            {{ isEditMode ? '确认修改' : '发起活动' }}
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
  import navSubBar from '../navbar/navSubBar.vue'
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  import {
    getAdminUserList
  } from '../../api/user.js'
  import {
    addPush,
    addPushImage,
    getPushDetail, // 🌟 新增：导入详情接口
    updatePush, // 🌟 假设存在更新接口
    updatePushImage,
    addAdminPush,
    addAdminPushImage,
    updateAdminPush,
    updateAdminPushImage
  } from '../../api/push'
  import {
    getToken
  } from '../../utils/token'
  import {
    getUserInfo
  } from '../../utils/storage.js'
  import {
    getPushTimeInSeconds,
    formatPushDateTime, // 🌟 新增：导入时间格式化工具
    decodeInterests // 🌟 新增：导入标签解码工具
  } from '../../utils/method.js'
  export default {
    components: {
      navSubBar
    },
    mixins: [tabbarMixin],
    data() {
      return {
        globalData: {
          navBarHeight: 0, // 导航栏高度
          menuRight: 0, // 胶囊距右方间距（方保持左、右间距一致）
          menuTop: 0, // 胶囊距底部间距（保持底部间距一致）
          menuHeight: 0, // 胶囊高度（自定义内容可与胶囊高度保证一致）
        },
        type: '/pages/index/addComponent',
        mainText: '',
        imageUrl: '', // 存储上传成功后的图片路径
        title: '', // 存储标题内容
        // 新增数据
        date: '', // 存储选择的日期
        time: '',
        timeRange: [
          '9am', '10am', '11am', '12pm', '1pm',
          '2pm', '3pm', '4pm', '5pm', '6pm', '7pm', '8pm', '9pm', '10pm',
          '11pm', '12pm', '1am', '2am', '3am', '4am', '5am', '6am', '7am', '8am'
        ],
        regionRange: [
          '狎鸥亭',
          '东大门',
          '江南',
          '弘大',
          '蚕室',
          '仁寺洞',
          '梨泰院',
          '明洞',
          '圣水',
          '新村',
          '钟路',
          '其它'
        ],
        timeIndex: 0, // 默认选中 '活动时间 (可选)'
        regionIndex: 0,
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
        address: '', // 地址
        region: '', // 地区
        // ⭐ 新增：必填项校验状态
        validationErrors: {
          mainText: false,
          time: false,
          address: false,
          region: false,
          ownerId: false // 🌟 新增校验位
        },
        // 🌟 新增：编辑模式状态
        pushId: null,
        isEditMode: false,
        isAdmin: false,
        searchKeyword: '', // 搜索框输入的文字
        ownerId: null, // 最终选中的用户ID
        allAdminUsers: [], // 缓存全量用户列表
        filteredUsers: [], // 搜索过滤后的结果
        showSuggestions: false, // 是否显示下拉框
      }
    },
    computed: {
      /**
       * 计算选中的兴趣标签的位掩码 (Bitmask) 值。
       * 规则: Bit N = 2^N。将所有选中的 Bit 值相加。
       */
      interestsValue() {
        // 使用 reduce 方法来累加位掩码
        return this.interestTags
          .filter(tag => tag.active) // 1. 筛选 active: true 的标签
          .reduce((total, tag) => {
            // 2. 对于每个选中的标签，计算 2^value (即 1 << tag.value)
            // 3. 将其加到总和中 (或使用位 OR 运算 |)
            return total + (1 << tag.value);
          }, 0); // 初始值为 0
      },
      // 🌟 新增：计算页面的标题
      pageTitle() {
        return this.isEditMode ? '修改帖子' : '发布新帖';
      },
      // 聚合选中的标签名称 (如果您还需要名称列表)
      selectedTagsNames() {
        return this.interestTags
          .filter(tag => tag.active)
          .map(tag => tag.name);
      }
    },
    onLoad(options) {
      this.getInitLogoHeight() // 自适应导航栏logo高度
      // 🌟 检查是否有 pushId
      if (options.pushId) {
        this.pushId = options.pushId;
        this.isEditMode = true; // 存在 pushId，进入编辑模式
        this.fetchPushDetailForEdit(options.pushId); // 调用回显方法
      }

      // 只有在非编辑模式且 date 未设置时，才设置今天的日期
      if (!this.date && !this.isEditMode) {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, '0');
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const year = today.getFullYear();
        this.date = `${month}/${day}/${year}`;
      }
    },
    async onShow() {
      const userInfo = getUserInfo();
      this.isAdmin = userInfo && userInfo.privilege === 65535;

      if (this.isAdmin) {
        // 1. 先加载用户列表
        await this.fetchAdminUserList();

        // 2. 如果是编辑模式，且已经有了 ownerId，重新校准一下 searchKeyword
        if (this.isEditMode && this.ownerId) {
          const user = this.allAdminUsers.find(u => u.id == this.ownerId);
          if (user) this.searchKeyword = user.nickname;
        }
      }
    },
    methods: {
      goBack() {
        uni.navigateBack()
      },
      // 🌟 获取全量用户列表用于前端模糊查询
      async fetchAdminUserList() {
        try {
          const {
            data
          } = await getAdminUserList();
          this.allAdminUsers = data || [];
        } catch (e) {
          console.error('获取用户列表失败', e);
        }
      },
      // 🌟 处理搜索输入
      handleSearchInput() {
        if (!this.searchKeyword || this.searchKeyword.trim() === '') {
          this.filteredUsers = [];
          this.showSuggestions = false;
          this.ownerId = null; // 🌟 清空 ID
          return;
        }
        // 模糊匹配用户名或ID
        const keyword = this.searchKeyword.toLowerCase();
        this.filteredUsers = this.allAdminUsers.filter(user =>
          (user.nickname && user.nickname.toLowerCase().includes(keyword)) ||
          String(user.id).includes(keyword)
        ).slice(0, 50); // 最多显示50个建议，防止页面卡顿

        this.showSuggestions = true;
      },
      // 🌟 选中建议用户
      selectUser(user) {
        this.searchKeyword = user.nickname;
        this.ownerId = user.id;
        this.showSuggestions = false;
        this.validationErrors.ownerId = false; // 清除错误状态
      },
      // 🌟 新增：获取帖子详情并回显到表单
      async fetchPushDetailForEdit(pushId) {
        try {
          const {
            data
          } = await getPushDetail({
            id: pushId
          });

          // 1. 填充基本字段
          this.title = data.pushTitle || '';
          this.mainText = data.pushContent || '';
          this.address = data.pushAddress || '';
          this.region = data.pushArea || '';
          this.ownerId = data.ownerId; // 🌟 必须存下 ID

          // --- 🌟 新增：用户输入框回显逻辑 ---
          if (this.isAdmin && this.ownerId) {
            // 如果此时全量列表还没加载完，可能找不到，建议在 onShow 或 onLoad 确保 fetchAdminUserList 已执行
            // 或者这里做一个兜底查找
            const user = this.allAdminUsers.find(u => u.id == this.ownerId);
            // console.log('user', user);
            if (user) {
              this.searchKeyword = user.nickname;
            } else {
              // 如果列表中还没加载出来，暂时显示 ID 或等待列表加载
              this.searchKeyword = `用户ID: ${this.ownerId}`;
            }
          }

          // 2. 处理日期和时间
          // 假设 data.pushTime 是时间戳或可被 formatPushDateTime 处理的格式
          const {
            date,
            time
          } = formatPushDateTime(data.pushTime);
          this.date = date; // 格式化后的日期 (如 DD/MM/YYYY)
          this.time = time; // 格式化后的时间 (如 9am)

          // 3. 处理图片回显 (⚠️ 需要注意图片路径和上传时的区别)
          // 假设后台返回的 data.imagePath 是完整的 URL 或可拼接的路径
          const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
            'https://api.dazipal.cn/dazipal';
          if (data.imagePath) {
            // 编辑时加载网络图片，但 uni.uploadFile 需要本地图片路径。
            // 如果编辑时不修改图片，只显示网络图片即可。如果要修改图片，需要重新选择。
            this.imageUrl = data.imagePath.startsWith('http') ? data.imagePath : (env + data.imagePath);
          }

          // 4. 处理兴趣标签 (解码位掩码)
          const activeTags = decodeInterests(data.interests);
          this.interestTags = this.interestTags.map(tag => {
            tag.active = activeTags.includes(tag.name);
            return tag;
          });

          // 5. 更新地区选择器的索引 (可选，取决于 regionRange 的顺序)
          const regionIndex = this.regionRange.findIndex(r => r === this.region);
          if (regionIndex !== -1) {
            this.regionIndex = regionIndex;
          }

        } catch (e) {
          console.error('回显数据失败', e);
          uni.showToast({
            title: '加载帖子详情失败',
            icon: 'none'
          });
        }
      },
      // 封装上传逻辑减少重复代码
      async uploadWithImage(url, formData) {
        return new Promise((resolve, reject) => {
          uni.uploadFile({
            url,
            filePath: this.imageUrl,
            name: 'file',
            formData,
            header: {
              'Authorization': 'Bearer ' + getToken()
            },
            success: (res) => res.statusCode === 200 ? resolve(res) : reject(res),
            fail: reject
          });
        });
      },
      async handleSubmit() {
        // 1. 初始化/重置错误状态
        this.validationErrors = {
          ownerId: false,
          mainText: false,
          time: false,
          address: false,
          region: false,
          image: false,
          title: false
        };

        // 2. 完整校验逻辑
        let isValid = true;
        let errorMsg = '';

        // 标题校验
        if (!this.title || !this.title.trim()) {
          this.validationErrors.title = true;
          isValid = false;
          errorMsg = '请输入标题';
        }
        // 正文校验 (mainText)
        else if (!this.mainText || !this.mainText.trim()) {
          this.validationErrors.mainText = true;
          isValid = false;
          errorMsg = '请输入活动详情内容';
        }
        // 地区校验 (region)
        else if (!this.region) {
          this.validationErrors.region = true;
          isValid = false;
          errorMsg = '请选择活动地区';
        }
        // 地址校验 (address)
        else if (!this.address || !this.address.trim()) {
          this.validationErrors.address = true;
          isValid = false;
          errorMsg = '请输入活动地点';
        }
        // 时间校验 (date & time)
        else if (!this.date || !this.time) {
          this.validationErrors.time = true;
          isValid = false;
          errorMsg = '请选择完整的活动日期和时间';
        }
        // 管理员特有校验
        else if (this.isAdmin) {
          if (!this.ownerId) {
            this.validationErrors.ownerId = true;
            isValid = false;
            errorMsg = '系统查询无此用户';
          }
          if (!this.imageUrl) {
            this.validationErrors.image = true;
            isValid = false;
            errorMsg = '管理员模式必须上传Banner图';
          }
        }

        if (!isValid) {
          uni.showToast({
            title: errorMsg,
            icon: 'none'
          });
          return;
        }

        // 3. 构造提交数据
        const pushTime = getPushTimeInSeconds(this.date, this.time);
        const commonData = {
          pushTitle: this.title.trim(),
          pushContent: this.mainText.trim(),
          pushAddress: this.address.trim(),
          pushArea: this.region,
          eventDate: this.date,
          pushTime,
          interests: this.interestsValue,
        };

        if (this.isEditMode) commonData.id = this.pushId;
        if (this.isAdmin) {
          commonData.ownerId = this.ownerId;
          commonData.pushStatus = 256; // 管理员发布直接通过
        }

        uni.showLoading({
          title: '提交中...',
          mask: true
        });

        try {
          const env = process.env.NODE_ENV === 'production' ?
            require('../../utils/prod.env') : require('../../utils/dev.env');
          const domain = env.API_BASE_URL;

          // 🚀 核心修改：精准判断是否为“新选的本地图片”
          // 逻辑：路径存在，且【不包含】服务器的资源存放路径关键字
          const hasNewImage = this.imageUrl &&
            !this.imageUrl.includes('/resources/images/') &&
            !this.imageUrl.includes('api.dazipal.cn');
          
          let res;
          // 4. 接口分流逻辑优化
          if (this.isEditMode) {
            // 【编辑模式】
            const updateUrl = this.isAdmin ? `${env.API_BASE_URL}/admin/push/update/image` :
              `${env.API_BASE_URL}/push/update/image`;

            if (hasNewImage) {
              // 有新图片，走上传文件接口
              res = await this.uploadWithImage(updateUrl, commonData);
            } else {
              // 没新图片，走普通 JSON 更新接口
              res = this.isAdmin ? await updateAdminPush(commonData) : await updatePush(commonData);
            }
          } else {
            // 【新增模式】
            const addUrl = this.isAdmin ? `${env.API_BASE_URL}/admin/push/add/image` :
              `${env.API_BASE_URL}/push/add/image`;

            if (this.imageUrl) {
              res = await this.uploadWithImage(addUrl, commonData);
            } else {
              res = this.isAdmin ? await addAdminPush(commonData) : await addPush(commonData);
            }
          }

          // 5. 统一处理响应结果
          uni.hideLoading();

          // 关键：处理内容审核 403
          if (res && (res.code === 403 || res.statusCode === 403)) {
            this.showSecurityModal();
            return;
          }

          uni.setStorageSync('needsRefresh', true);
          uni.showToast({
            title: '提交成功',
            icon: 'success'
          });
          setTimeout(() => uni.navigateBack(), 1300);

        } catch (e) {
          uni.hideLoading();
          this.handleError(e);
        }
      },

      // 抽离安全提示弹窗
      showSecurityModal() {
        uni.showModal({
          title: '内容审核提示',
          content: '内容涉及敏感或违规信息（文字或图片），请修改后重新提交',
          showCancel: false,
          confirmText: '我知道了'
        });
      },

      // 抽离错误处理逻辑
      handleError(e) {
        console.error('提交失败详情:', e);
        const statusCode = e.statusCode || (e.data && e.data.status);
        if (statusCode === 403) {
          this.showSecurityModal();
          return;
        }

        let showMsg = '网络异常，请稍后重试';
        if (e.data && e.data.message) showMsg = e.data.message;
        else if (e.message) showMsg = e.message;

        uni.showModal({
          title: '提交失败',
          content: showMsg,
          showCancel: false
        });
      },
      // 日期选择事件
      bindDateChange(e) {
        // 格式化日期为图片中的 28/04/2025 格式 (可选，picker返回的是 YYYY-MM-DD)
        const dateParts = e.detail.value.split('-'); // e.detail.value = "2025-04-28"
        // console.log('dateParts', dateParts);
        this.date = `${dateParts[1]}/${dateParts[2]}/${dateParts[0]}`;
      },

      // 时间选择事件
      bindTimeChange(e) {
        this.time = this.timeRange[e.detail.value]
      },
      // 选择地点
      bindregionChange(e) {
        this.region = this.regionRange[e.detail.value]
      },
      // 兴趣标签点击切换状态
      toggleTag(tagName) {
        const tag = this.interestTags.find(t => t.name === tagName);
        if (tag) {
          tag.active = !tag.active;
        }
      },
      chooseImage() {
        uni.chooseImage({
          count: 1,
          sizeType: ['original', 'compressed'],
          sourceType: ['album', 'camera'],
          success: (res) => {
            const tempFilePath = res.tempFilePaths[0];

            // **🚀 关键优化：将临时文件保存为本地永久文件**
            uni.getFileSystemManager().saveFile({
              tempFilePath: tempFilePath,
              success: (saveRes) => {
                // saveRes.savedFilePath 是保存后的永久本地路径 (例如 file://... 或 wxfile://usr/...)
                this.imageUrl = saveRes.savedFilePath;
                uni.showToast({
                  title: '图片上传成功',
                  icon: 'success'
                });
                // console.log('保存后的永久路径:', this.imageUrl);
              },
              fail: (err) => {
                console.error('保存文件失败', err);
                // uni.showToast({
                //   title: '文件保存失败',
                //   icon: 'none'
                // });
                // 如果保存失败，至少先用临时路径显示
                this.imageUrl = tempFilePath;
              }
            });
          },
          fail: (err) => {
            console.log('取消选择或失败', err);
          }
        });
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
  }

  // 基础颜色定义
  @bg-color: #e2e8f0;
  @border-color: #e5e5e5;
  @text-color: #333;
  @placeholder-color: #999;
  @primary-color: #000; // 接近图片中上传框的蓝色调

  .form-container {
    padding: 50rpx;
    background-color: #f8fafc; // 假设页面背景是白色
  }

  .form-item {
    margin-bottom: 40rpx;
  }

  .label {
    display: block;
    font-size: 28rpx;
    color: @text-color;
    margin-bottom: 20rpx;
  }

  .paragraph-input {
    width: 100%;
    min-height: 200rpx;
    /* 初始高度 */
    padding: 20rpx;
    border-radius: 50rpx;
    background-color: #fff;
    border: 2rpx solid #e5e5e5;
    font-size: 28rpx;
    line-height: 1.6;
    box-sizing: border-box;
    white-space: pre-line;
    /* placeholder 的换行有效 */
  }

  // --- 图片上传区域样式 ---
  .image-upload-area {
    width: 100%;
    height: 300rpx;
    /* 高度可根据需求调整 */
    border-radius: 20rpx;
    overflow: hidden;
    background-color: @bg-color;
    border: 2rpx solid @border-color;
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
  }

  .upload-placeholder {
    font-size: 28rpx;
    color: @primary-color;
    /* 占位符文字颜色接近图片中的蓝色调 */
  }

  .uploaded-image {
    width: 100%;
    height: 100%;
  }

  // --- 标题输入框样式 ---
  .title-input {
    width: 100%;
    height: 96rpx;
    padding: 0 30rpx;
    box-sizing: border-box;
    border-radius: 45rpx;
    /* 圆角输入框 */
    font-size: 28rpx;
    color: @text-color;
    background-color: #fff;
    border: 2rpx solid @border-color;

    &::placeholder {
      color: @placeholder-color;
    }
  }

  // --- 日期和时间组样式 ---
  .date-time-group {
    display: flex;
    justify-content: space-between;
    gap: 30rpx;
  }

  .date-time-col {
    flex: 1;
  }

  .picker-container {
    position: relative;
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    border-radius: 45rpx;
    border: 2rpx solid #e5e5e5;
    overflow: hidden;
    padding: 0 30rpx;
    box-sizing: border-box;
  }

  .picker-input {
    font-size: 28rpx;
    color: @text-color; // 使用前面定义的颜色变量
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .time-picker-container {
    background-color: transparent; // 时间选择器背景透明，模拟下拉框样式
    border: 2rpx solid @border-color;
    box-shadow: 0 0 10rpx rgba(0, 0, 0, 0.05); // 模拟浮动/下拉的阴影效果
  }

  .dropdown-arrow {
    font-size: 24rpx;
    color: #999;
  }

  .interest-tags-container {
    display: flex;
    flex-wrap: wrap;
  }

  .interest-tag {
    box-sizing: border-box;
    width: calc(25% - 60rpx);
    margin: 30rpx;
    text-align: center;

    padding: 18rpx 0;
    border-radius: 40rpx;
    font-size: 24rpx;
    color: #666;
    background-color: #fff;
    transition: all 0.2s;
  }

  .interest-tag.active {
    background-color: #fff2f0;
  }


  // --- 地址和地区输入框样式 (复用标题输入框样式，但圆角可以改为小圆角) ---
  .address-input {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    padding: 0 30rpx;
    box-sizing: border-box;
    border-radius: 60rpx;
    font-size: 28rpx;
    color: #333;
    background-color: #fff;
    border: 2rpx solid #e5e5e5;

    &::placeholder {
      color: @placeholder-color;
    }
  }

  .button-group {
    display: flex;
    justify-content: space-between;
    padding: 20rpx 0 60rpx;
  }

  .uni-button {
    height: 90rpx;
    line-height: 90rpx;
    border-radius: 45rpx;
    font-size: 28rpx;
    text-align: center;
    margin: 0 10rpx;
    /* 删除 flex: 1；不要让它平均分 */
  }

  .uni-button::after {
    border: none;
  }

  /* 取消按钮 35% */
  .cancel-button {
    flex: 0 0 38%;
    background-color: #ffffff;
    color: #ff6b6b;
    border: 2rpx solid #ff6b6b;

    ::v-deep button:after {
      border: none !important;
    }
  }

  /* 发布按钮 65% */
  .post-button {
    flex: 0 0 56%;
    background-color: #ff6b6b;
    color: #ffffff;
  }

  /* 🌟 管理员联想搜索样式 */
  .search-container {
    position: relative;
    width: 100%;
  }

  .search-suggestions {
    position: absolute;
    top: 88rpx;
    left: 0;
    right: 0;
    background: #ffffff;
    border: 1px solid #e5e5e5;
    border-radius: 12rpx;
    max-height: 400rpx;
    z-index: 99;
    box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.1);
  }

  .suggestion-item {
    padding: 24rpx;
    border-bottom: 1px solid #f8f8f8;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .suggestion-item:active {
    background-color: #f0f0f0;
  }

  .user-name {
    font-size: 28rpx;
    color: #333;
    font-weight: 500;
  }

  .user-id {
    font-size: 24rpx;
    color: #999;
  }
</style>