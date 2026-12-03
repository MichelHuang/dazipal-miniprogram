<template>
<view class="container">
  <view class="form-group">
    <view class="form-item">
       <text class="label">当前密码</text>
       <view class="input-box">
        <text class="iconfont icon-mima icon"></text>
        <input class="input" type="password" password="" placeholder="请输入当前密码" v-model="currentPassword" />
    </view>
 </view>

      <view class="form-item">
        <view class="pwd-layout">
          <text class="required-star">*</text> <text class="label">新密码</text>
        </view>
        <view class="input-box">
          <text class="iconfont icon-mima icon"></text>
          <input class="input" type="password" password="" placeholder="请输入新密码" v-model="newPassword" />
        </view>
      </view>

      <view class="form-item">
        <view class="pwd-layout">
          <text class="required-star">*</text><text class="label">重复新密码</text>
        </view>
        <view class="input-box" :style="{
    borderColor: passwordMismatch ? '#ff0000' : '#e2e8f0'
}">
          <text class="iconfont icon-mima icon"></text>
          <input class="input" type="password" password="" placeholder="请再次输入新密码" v-model="confirmPassword" />
        </view>
        <text v-if="passwordMismatch" class="error-tip">两次输入的新密码不一致</text>
      </view>
         
    </view>

        <view class="button-area">
            <button class="update-button" @click="updatePassword" :disabled="isSubmitting">
                {{ isSubmitting ? '更新中...' : '更新' }}
              </button>
          </view>

      </view>
</template>

<script>
  import {
    updatePassword as updatePasswordApi
  } from '../../api/user.js' // 重命名以避免与方法名冲突
  import md5 from 'js-md5' // 引入 MD5 库

  export default {
    data() {
      return {
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        passwordMismatch: false, // 用于显示密码不一致的提示
        isSubmitting: false, // 防止重复提交
      }
    },
    watch: {
      // 监听新密码或确认密码变化，实时清除密码不一致的提示
      newPassword() {
        this.passwordMismatch = false;
      },
      confirmPassword() {
        this.passwordMismatch = false;
      }
    },
    methods: {
      // 🌟 校验必填字段
      validateForm() {
        // 💥 移除对 currentPassword 的校验
        if (!this.newPassword.trim()) {
          uni.showToast({
            title: '新密码不能为空',
            icon: 'none'
          });
          return false;
        }
        if (!this.confirmPassword.trim()) {
          uni.showToast({
            title: '重复新密码不能为空',
            icon: 'none'
          });
          return false;
        }
        return true;
      },

      async updatePassword() {
        if (this.isSubmitting) return;

        // 1. 必填字段校验
        if (!this.validateForm()) {
          return;
        }

        // 2. 新密码一致性校验
        if (this.newPassword !== this.confirmPassword) {
          this.passwordMismatch = true;
          uni.showToast({
            title: '两次新密码输入不一致',
            icon: 'none'
          });
          return;
        }
        this.passwordMismatch = false;

        // 3. 密码 MD5 加密
        const encryptedCurrent = this.currentPassword ? md5(this.currentPassword) : undefined;
        const encryptedNew = md5(this.newPassword);

        // 4. 接口要求：orig (当前密码 MD5) 和 new (新密码 MD5)
        const params = {
          orig: encryptedCurrent,
          new: encryptedNew
        };

        this.isSubmitting = true;
        uni.showLoading({
          title: '更新中'
        });

        try {
          // 5. 调用更新密码接口
          const response = await updatePasswordApi(params);

          uni.hideLoading();

          // 假设接口成功返回 code: 200, data: true
          if (response.code === 200 && response.data === true) {
            uni.showToast({
              title: '密码修改成功',
              icon: 'success'
            });

            // 成功后清除输入框内容并返回
            this.currentPassword = '';
            this.newPassword = '';
            this.confirmPassword = '';

            setTimeout(() => {
              uni.navigateBack(); // 返回上一页 (设置页)
            }, 1000);
          } else {
            // 接口返回失败，显示错误信息
            throw new Error(response.msg || '修改失败，请检查原密码是否正确');
          }
        } catch (error) {
          uni.hideLoading();
          console.error('修改密码失败:', error);
          uni.showToast({
            title: error.message || '修改失败，请重试',
            icon: 'none'
          });
        } finally {
          this.isSubmitting = false;
        }
      }
    }
  }
</script>

<style lang="less" scoped>
  .container {
    padding: 30rpx; // 页面整体内边距
    background-color: #f8fafc; // 假设背景是白色
    min-height: 100vh;
  }

  .error-tip {
    color: #ff0000;
    font-size: 24rpx;
    margin-top: 10rpx;
    display: block;
  }

  .form-group {
    padding-top: 20rpx; // 表单组顶部留白
  }

  .form-item {
    margin-bottom: 40rpx; // 每组输入框的底部间距

    .label {
      display: block; // 确保标签独占一行
      font-size: 30rpx;
      margin-left: 10rpx;
      color: #333;
      margin-bottom: 20rpx; // 标签和输入框的间距
      font-weight: bold; // 标签可以加粗
    }
    
    .pwd-layout {
      display: flex;
    }

    .required-star {
      color: #ff0000;
      /* 红色星号 */
      margin-left: 5rpx;
      /* 与文字保持一点距离 */
      font-weight: normal;
      /* 保持星号不被加粗 */
    }

    .input-box {
      display: flex;
      align-items: center;
      height: 100rpx;
      border: 2rpx solid #e2e8f0; // 边框颜色
      border-radius: 50rpx; // 大概是高度的一半，实现圆角
      padding: 0 40rpx; // 左右内边距
      background-color: #fff; // 略微灰色的背景以增强立体感

      // 阴影或更强的边框可以根据实际效果调整
      // box-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.05); 

      .icon {
        font-size: 38rpx; // 图标大小
        color: #999;
        margin-right: 20rpx; // 图标和输入框的间距
      }

      .input {
        flex: 1; // 占据剩余空间
        height: 100%;
        font-size: 30rpx;
        color: #333;

        // 占位符颜色
        &::placeholder {
          color: #ccc;
        }
      }
    }
  }

  .button-area {
    padding-top: 20rpx; // 按钮上方的间距
  }

  .update-button {
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    background-color: #ff6b6b; // 按钮的粉红色
    color: #ffffff;
    font-size: 30rpx;
    border-radius: 50rpx; // 高度的一半

    // 移除 uni-button 默认的边框
    &::after {
      border: none;
    }
  }
</style>