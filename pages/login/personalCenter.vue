<template>
  <view class="container">
    <view class="main-content">
      <view class="avatar-section">
        <button open-type="chooseAvatar" @chooseavatar="chooseAvatarFn" class="avatar-btn">

          <template v-if="userInfo.avatarUrl">
            <image :src="userInfo.avatarUrl" mode="aspectFill" class="avatar-image"></image>
          </template>
          <template v-else>
            <view class="avatar-placeholder">
              <text class="iconfont icon-icontouxiang placeholder-icon"></text>
            </view>
          </template>

        </button>

        <view class="edit-icon-badge">
          <van-icon name="photo-o" />
        </view>

      </view>
      <view class="info-item input-item">
        <text class="label">昵称</text>
        <input class="input-field" type="nickname" v-model="formData.nickname" placeholder="请输入您的昵称" />
      </view>
      <view class="info-item input-item">
        <text class="label">电子邮箱</text>
        <input class="input-field" type="text" v-model="formData.email" placeholder="请输入您的电子邮箱" />
      </view>

      <view class="info-item gender-select">
        <text class="label">性别</text>
        <view class="options-row">
          <view :class="['option-tag', { 'active': formData.gender === 1 }]" @click="selectGender(1)">
            <text class="iconfont icon-nan gender"></text> 男
          </view>
          <view :class="['option-tag', { 'active': formData.gender === 2 }]" @click="selectGender(2)">
            <text class="iconfont icon-nv gender" style="font-size: 27rpx;"></text> 女
          </view>
          <view :class="['option-tag', { 'active': formData.gender === 0 }]" @click="selectGender(0)">
            其他
          </view>
        </view>
      </view>

      <view class="mbti-section">
        <text class="section-title">MBTI</text>
        <view class="mbti-grid">
          <view v-for="mbti in mbtiTypes" :key="mbti" :class="['mbti-tag', { 'active': formData.mbti === mbti }]"
            @click="selectMbti(mbti)">
            {{ mbti }}
          </view>
        </view>
      </view>

      <!--      <view class="selected-tags-summary">
        <view class="line-divider"></view>
        <view class="selected-items">
          <view v-if="formData.gender === 'female'" class="selected-tag">
            <text class="iconfont icon-nv girl"></text><text>女</text>
          </view>
          <view v-else-if="formData.gender === 'male'" class="selected-tag">
             <text class="iconfont icon-nan boy"></text><text >男</text>
          </view>
         <view v-else-if="formData.gender === 'other'" class="selected-tag">
           <text>其他</text>
         </view>
          
          <text v-if="formData.mbti" class="selected-tag">{{ formData.mbti }}</text>
          
          <text class="selected-count"> - 已选择{{ selectedCount }}个</text>
        </view>
        <view class="line-divider"></view>
      </view> -->

    </view>

    <view class="save-button-container">
      <button class="save-button" @click="saveProfile">
        保存
      </button>
    </view>
  </view>
</template>

<script>
  import {
    updateUser,
    getUser
  } from '../../api/user.js' // 只需要 updateUser
  // uni-app 的文件上传通常不通过封装的 api.js 而是直接调用 uni.uploadFile
  import {
    getToken
  } from '../../utils/token'
  import {
    getUserInfo,
    setUserInfo
  } from '../../utils/storage.js'
  export default {
    data() {
      return {
        userInfo: {
          avatarUrl: '' // 用于展示的头像URL
        },
        formData: {
          email: '',
          nickname: '',
          gender: '', // 存储 'male', 'female', 'other'
          mbti: '',
        },
        // 完整的 MBTI 类型列表
        mbtiTypes: [
          'INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP',
          'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP',
        ],
        pageType: '',
        isSaving: false, // 防止重复提交
        // 🌟 请确保你的 BASE_URL 是正确的接口地址前缀
        BASE_URL: '你的接口基础地址/user/update/avatar'
      }
    },
    computed: {
      selectedCount() {
        let count = 0;
        if (this.formData.nickname) count++;
        if (this.formData.email) count++;
        if (this.formData.gender) count++;
        if (this.formData.mbti) count++;
        return count;
      }
    },
    onLoad(options) {
      // 🌟 接收页面参数中的 type
      if (options && options.type) {
        this.pageType = options.type;
      }
    },
    onShow() {
      this.getUser()
    },
    methods: {
      async getUser() {
        const userInfo = getUserInfo()
        const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
          'https://api.dazipal.cn/dazipal'
        if (userInfo.avatarPath) this.userInfo.avatarUrl = `${env}/${userInfo.avatarPath}`
        this.formData.email = userInfo.email
        this.formData.nickname = userInfo.nickname
        this.formData.gender = userInfo.gender
        this.formData.mbti = userInfo.mbti
        // const { data } s= await getUser()
        // console.log('data', getUserInfo());
      },
      goBack() {
        uni.navigateBack();
      },
      // 🌟 优化 goBack 方法，根据 pageType 决定跳转逻辑
      goBackOrHome() {
        if (this.pageType === 'register') {
          // 从登录页进入，跳转到首页
          uni.reLaunch({
            url: '/pages/index/HomeComponent' // 确保路径正确
          });
        } else {
          // 默认返回上一页
          uni.navigateBack();
        }
      },
      validateEmail(email) {
        if (!email) return true; // 邮箱非必填，如果为空字符串则认为通过验证

        // 常见的邮箱正则表达式：user@domain.com
        const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

        // 清除首尾空格后进行匹配
        return regex.test(String(email).trim());
      },
      // ** 1. 头像选择和上传逻辑 **
      chooseAvatarFn(e) {
        const tempFilePath = e.detail.avatarUrl;

        if (tempFilePath) {
          this.uploadAvatar(tempFilePath);
        }
      },

      async uploadAvatar(tempFilePath) {
        uni.showLoading({
          title: '头像上传中...'
        });

        // ⚠️ 假设您的环境配置是通过 require 引入的
        // 请根据您的项目实际情况调整 BASE_URL 和 UPLOAD_URL 的获取方式
        try {
          // 尝试获取环境配置
          const env = process.env.NODE_ENV === 'production' ? require('../../utils/prod.env') : require(
            '../../utils/dev.env');
          const API_BASE_URL = env.API_BASE_URL; // 例如: https://api.dazipal.cn/dazipal

          // 拼接完整的上传接口地址
          const UPLOAD_URL = `${API_BASE_URL}/user/update/avatar`;

          // 🌟 用于前端展示的图片前缀
          const IMAGE_URL = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
            'https://api.dazipal.cn/dazipal';

          // 1. 调用 uni.uploadFile 上传文件
          const uploadFileRes = await uni.uploadFile({
            url: UPLOAD_URL,
            filePath: tempFilePath,
            name: 'file', // 接口要求的文件字段名
            header: {
              // 必须带上 Authorization Token
              'Authorization': 'Bearer ' + getToken()
            },
          });

          // 2. 处理 uni.uploadFile 的返回值
          // 统一处理 uni.uploadFile 可能返回 [err, res] 或 res 的情况
          const res = uploadFileRes[1] || uploadFileRes;

          if (res.statusCode !== 200) {
            // HTTP 状态码非 200，请求失败
            throw new Error(`请求失败，状态码: ${res.statusCode}`);
          }

          // 3. 解析服务器返回的 JSON 字符串
          const responseData = JSON.parse(res.data);

          // 4. 检查业务状态码
          if (responseData.code !== 200) {
            // 业务接口返回失败
            throw new Error(responseData.msg || '头像上传失败');
          }

          // 5. 获取并校验新的头像相对路径
          // 假设 responseData.data 返回的是头像的相对路径，例如: /resources/images/users/1/image.jpg
          const avatarRelativePath = responseData.data;

          if (!avatarRelativePath) {
            throw new Error('头像上传成功但未获取到新路径');
          }

          // 6. 更新本地存储的用户信息（核心需求）
          const currentUserInfo = getUserInfo();

          if (currentUserInfo) {
            // 更新用户信息对象的头像路径字段
            currentUserInfo.avatarPath = avatarRelativePath;

            // 重新存储更新后的用户信息对象
            setUserInfo(currentUserInfo);
          }

          // 7. 更新本地 data，立即刷新页面显示的头像
          const fullAvatarUrl = `${IMAGE_URL}${avatarRelativePath}`;
          this.userInfo.avatarUrl = fullAvatarUrl;

          uni.hideLoading();
          uni.showToast({
            title: '头像更新成功',
            icon: 'success'
          });

        } catch (error) {
          uni.hideLoading();
          console.error('头像上传失败:', error);
          uni.showToast({
            title: error.message || '头像更新失败',
            icon: 'none'
          });
        }
      },

      // ** 2. 信息修改和保存逻辑 (与上次保持一致) **
      selectGender(gender) {
        this.formData.gender = gender;
      },

      selectMbti(mbti) {
        this.formData.mbti = this.formData.mbti === mbti ? '' : mbti;
      },

      async saveProfile() {
        if (this.isSaving) return;

        // 🌟 必填字段校验
        if (!this.formData.nickname || String(this.formData.nickname).trim() === '') {
          uni.showToast({
            title: '昵称不能为空',
            icon: 'none'
          });
          return;
        }
        // 注意：0, 1, 2 都是有效值，只有空字符串/null/undefined才算未选择
        if (this.formData.gender === '' || this.formData.gender === null || this.formData.gender === undefined) {
          uni.showToast({
            title: '请选择性别',
            icon: 'none'
          });
          return;
        }
        if (!this.userInfo.avatarUrl) {
          uni.showToast({
            title: '请选择头像',
            icon: 'none'
          });
          return;
        }
        // --- 🚀 修复后的电子邮箱格式校验 ---
        // 1. 确保 email 是字符串。如果 formData.email 为空，则取空字符串 ''
        const emailInput = this.formData.email || '';
        const email = String(emailInput).trim();

        // 2. 检查逻辑：只有在 email 真的有内容时才进行正则校验
        if (email && !this.validateEmail(email)) {
          uni.showToast({
            title: '电子邮箱格式不正确',
            icon: 'none'
          });
          return; // 验证失败，停止
        }

        this.isSaving = true;
        uni.showLoading({
          title: '保存中...'
        });

        // 构造请求参数 (保持不变)
        const updateParams = {
          nickname: this.formData.nickname, // 必填，不设为 undefined
          email: this.formData.email || '',
          gender: this.formData.gender, // 必填，不设为 undefined
          mbti: this.formData.mbti || '',
        };

        Object.keys(updateParams).forEach(key => {
          if (updateParams[key] === undefined) {
            delete updateParams[key];
          }
        });

        try {
          // 调用 updateUser 接口 (/user/update)
          const {
            data
          } = await updateUser(updateParams);

          // 假设接口返回的是最新的用户信息对象
          setUserInfo(data);

          uni.showToast({
            title: '信息更新成功',
            icon: 'success',
            duration: 1300 // 持续时间 1.5 秒
          });

          // 🌟 调用新的返回逻辑
          setTimeout(() => {
            this.goBackOrHome();
          }, 1300);

        } catch (error) {
          // console.error('信息保存失败:', error);
          uni.showToast({
            title: '信息更新失败，请重试',
            icon: 'none'
          });
        } finally {
          uni.hideLoading();
          this.isSaving = false;
        }
      }
    }
  }
</script>

<style lang="less" scoped>
  /*
  注意：uni-app/Vue 建议使用 rpx 作为尺寸单位，以适应不同屏幕。
  以下代码使用 CSS 变量和 rpx，如果您使用的是纯 Less，可以更灵活地定义颜色变量。
*/
  @border-color: #e0e0e0;
  @primary-green: #FFEFE8; // 模仿图中的完成按钮颜色
  @primary-pink: #f4625b; // 更新按钮的红色
  @avatar-base-size: 196rpx;
  @badge-size: 60rpx;

  .container {
    display: flex;
    flex-direction: column;
    min-height: 100vh; // 确保页面占据整个视口高度
    background-color: #f8f8f8;
    /* 为底部的保存按钮留出空间 */
  }

  ::v-deep .avatar-btn {
    width: 196rpx; // 占位宽度
    height: 196rpx; // 占位高度
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    background: none;
    color: inherit;
    border: none;
    padding: 0;
    font: inherit;
    cursor: pointer;
    outline: inherit;
  }

  .avatar-btn::after {
    border: none;
  }

  // -------------------
  // 头像区域
  // -------------------
  .avatar-section {
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 30rpx 0 60rpx;
    position: relative;
    // 容器尺寸只需要和头像主体一样大
    width: @avatar-base-size;
    height: @avatar-base-size;
    // 确保居中
    margin-left: auto;
    margin-right: auto;
    // 移除这里的 padding
  }

  // 头像/占位符主体样式 (应用于 image 或 placeholder view)
  .avatar-image,
  .avatar-placeholder {
    width: @avatar-base-size;
    height: @avatar-base-size;
    // 保持圆形
    border-radius: 50%;
    overflow: hidden;
    border: 2rpx solid #ccc;
    // 移除 padding 和 box-sizing，让图片内容占满 200rpx
    // 占位符背景色和边框
    background-color: #efece8;
    border: 2rpx solid #ccc !important;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    // 如果需要白色外描边效果，可以使用 box-shadow 替代 border：
    /* box-shadow: 0 0 0 4rpx #ffffff, 0 0 0 6rpx @border-color; 
  */

    ::v-deep .placeholder-icon {
      font-size: 100rpx;
      color: #c6c3bd;
    }
  }

  // -------------------
  // 编辑图标徽章
  // -------------------
  .edit-icon-badge {
    position: absolute;
    // 调整定位，使其完全贴合圆形的右上角
    top: 0;
    bottom: 0;
    right: 0;
    width: @badge-size;
    height: @badge-size;
    border-radius: 50%;
    background-color: @primary-pink;
    display: flex;
    justify-content: center;
    align-items: center;
    color: #fff;
    // 模拟白边：注意这里的 4rpx 边框会增加徽章的实际尺寸到 56rpx
    border: 4rpx solid #ffffff;
    box-sizing: border-box; // 让徽章尺寸计算更准确
  }

  /* --- 顶部栏样式 --- */
  .header {
    display: flex;
    align-items: center;
    padding: 20rpx 30rpx;
    background-color: #ffffff;
    border-bottom: 1rpx solid #eee;

    .back-arrow {
      font-size: 40rpx;
      font-weight: bold;
      padding-right: 30rpx;
    }

    .title {
      font-size: 36rpx;
      font-weight: bold;
      flex-grow: 1;
      text-align: center;
      margin-left: -50rpx;
      /* 居中标题 */
    }
  }

  /* --- 主体内容区域 --- */
  .main-content {
    padding: 20rpx 30rpx;
  }

  .info-item {
    background-color: #ffffff;
    padding: 20rpx 30rpx;
    border-radius: 10rpx;
    margin-bottom: 20rpx;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .label {
    font-size: 30rpx;
    color: #333;
    width: 150rpx;
    /* 固定宽度，对齐 */
    flex-shrink: 0;
  }

  /* 电子邮箱输入框样式 */
  .input-field {
    flex-grow: 1;
    text-align: right;
    font-size: 30rpx;
    color: #666;
  }

  /* 性别选择区域 */
  .gender-select {
    .options-row {
      display: flex;
      gap: 15rpx;
    }

    .option-tag {
      padding: 10rpx 20rpx;
      border: 1rpx solid #e0e0e0;
      border-radius: 30rpx;
      font-size: 26rpx;
      color: #666;
      background-color: #f0f0f0;

      &.active {
        background-color: @primary-green;
        /* 浅绿背景 */
        border-color: @primary-green;
        color: #ff6b6b;
      }

      .gender {
        font-size: 28rpx;
        margin-right: 6rpx;
      }
    }
  }

  /* --- MBTI 部分样式 --- */
  .mbti-section {
    padding: 30rpx 0;
  }

  .section-title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 30rpx;
    display: block;
  }

  .mbti-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    /* 每行 4 个 */
    gap: 20rpx;
    /* 间隔 */
  }

  .mbti-tag {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 25rpx 0;
    border-radius: 10rpx;
    background-color: #ffffff;
    border: 1rpx solid #e0e0e0;
    font-size: 30rpx;
    font-weight: 500;
    color: #333;

    &.active {
      background-color: @primary-green; // 模仿原图中的紫色标签背景
      border-color: @primary-green; // 模仿原图中的紫色标签边框
      color: #FF6B6B;
      font-weight: bold;
    }
  }

  /* --- 已选择标签总结区域 --- */
  .selected-tags-summary {
    margin-top: 40rpx;

    .line-divider {
      border-top: 1rpx solid #eee;
      margin: 15rpx 0;
    }

    .selected-items {
      display: flex;
      align-items: center;
      padding: 10rpx 0;
    }

    .selected-tag {
      padding: 8rpx 15rpx;
      border-radius: 30rpx;
      margin-right: 15rpx;
      font-size: 26rpx;
      // 采用与 MBTI 选中相似的样式
      background-color: lighten(#935dc0, 30%);
      color: #935dc0;

      .girl {
        font-size: 27rpx;
        margin-right: 5rpx;
      }

      .boy {
        font-size: 28rpx;
        margin-right: 5rpx;
      }
    }

    .selected-count {
      font-size: 28rpx;
      color: #666;
      margin-left: auto;
      /* 推到最右边 */
    }
  }

  /* --- 底部保存按钮 --- */
  .save-button-container {
    // position: fixed;
    // bottom: 0;
    // left: 0;
    // right: 0;
    padding: 20rpx 30rpx;
    // background-color: #ffffff;
    // box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
  }

  .save-button {
    background-color: #FF6B6B;
    color: #ffffff;
    font-size: 32rpx;
    height: 90rpx;
    line-height: 90rpx;
    border-radius: 45rpx;
    width: 100%;

    &:active {
      opacity: 0.8;
      /* 点击反馈 */
    }

    // 覆盖 uni-app 默认的 button 边框
    &::after {
      border: none;
    }
  }
</style>