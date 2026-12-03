<template>
  <view class="agreement-modal" v-if="visible" @touchmove.stop.prevent="() => {}">
    <view class="modal-content">

      <view class="modal-header">
        <text class="title">{{ modalTitle }}</text>
        <van-icon name="close" class="close-icon" @click="handleClose" />
      </view>

      <scroll-view scroll-y class="modal-body-fixed" :style="{ height: scrollViewHeight }">
        <view class="policy-container" v-html="policyContent"></view>
      </scroll-view>

      <view class="modal-footer">
        <view class="checkbox-area">
          <van-checkbox checked-color="#03c161" :value="localChecked" shape="square" @change="toggleLocalChecked"
            icon-size="30rpx" custom-class="modal-checkbox">
            <text class="agreement-text">
              如您点击“同意并关闭”，即表示您已阅读并理解以上内容。
            </text>
          </van-checkbox>
        </view>
        <button class="confirm-btn" :disabled="!localChecked" @click="handleConfirm">
          同意并关闭
        </button>
      </view>
    </view>
  </view>
</template>

<script>
  // 导入协议内容 (假设路径正确)
  import {
    PRIVACY_POLICY_HTML,
    TERMS_OF_SERVICE_HTML
  } from '../../utils/policyContent.js';

  export default {
    props: {
      visible: { // 控制弹窗是否显示
        type: Boolean,
        default: false
      },
      type: { // 'privacy' 或 'terms'
        type: String,
        default: 'privacy'
      },
      parentChecked: { // 外部协议的选中状态
        type: Boolean,
        default: false
      }
    },
    data() {
      return {
        localChecked: false, // 弹窗内的复选框状态
        scrollViewHeight: '600rpx', // 动态计算的高度变量，提供安全默认值
      };
    },

    // 核心：组件挂载后计算滚动区域高度
    mounted() {
      this.calculateScrollViewHeight();
    },

    watch: {
      visible(newVal) {
        if (newVal) {
          this.localChecked = this.parentChecked;
          // 弹窗可见时重新计算高度，确保适配
          this.calculateScrollViewHeight();
        }
      },
      parentChecked(newVal) {
        this.localChecked = newVal;
      }
    },
    computed: {
      modalTitle() {
        return this.type === 'privacy' ? '《隐私政策》' : '《用户协议》';
      },
      policyContent() {
        return this.type === 'privacy' ? PRIVACY_POLICY_HTML : TERMS_OF_SERVICE_HTML;
      }
    },
    methods: {
      // 核心：计算滚动区域高度的方法
      calculateScrollViewHeight() {
        try {
          const res = uni.getSystemInfoSync();
          const windowHeightRpx = res.windowHeight * (750 / res.windowWidth);

          // 🌟 修正后的关键值：头部和底部的总估算高度 (rpx)
          // 头部: 约 100rpx
          // 底部: 约 200rpx (padding+复选框区域+按钮)
          const headerFooterHeightRpx = 300;

          // 模态框最大高度 (80vh)
          const modalMaxHeightRpx = windowHeightRpx * 0.8;

          // 实际可滚动区域的高度：弹窗最大高度 - 固定区域总高度 - 安全边距
          // 额外减去 10rpx 的安全边距，防止 rpx 转换误差
          const calculatedHeightRpx = (modalMaxHeightRpx - headerFooterHeightRpx) - 10;

          if (calculatedHeightRpx > 0) {
            this.scrollViewHeight = `${calculatedHeightRpx}rpx`;
          } else {
            this.scrollViewHeight = '500rpx';
          }

        } catch (e) {
          console.error('获取系统信息失败', e);
          this.scrollViewHeight = '500rpx';
        }
      },
      toggleLocalChecked(event) {
        this.localChecked = event.detail;
      },
      handleClose() {
        this.$emit('update:visible', false);
      },
      handleConfirm() {
        if (this.localChecked) {
          this.$emit('confirm-agreement', this.type);
          this.handleClose();
        }
      }
    }
  };
</script>

<style lang="less" scoped>
  /* --- 模态框基础 --- */
  .agreement-modal {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background-color: rgba(0, 0, 0, 0.6);
    z-index: 10000;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .modal-content {
    width: 650rpx;
    margin-top: 60rpx;
    max-height: 82vh;
    background-color: #ffffff;
    border-radius: 20rpx;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  /* --- 头部样式 --- */
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    flex-shrink: 0;

    /* 优化：用阴影替代硬边框，增强层次感 */
    border-bottom: none;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
    position: relative;
    z-index: 10;

    .title {
      font-size: 34rpx;
      font-weight: bold;
      color: #333;
    }

    .close-icon {
      font-size: 40rpx;
      color: #999;
    }
  }

  /* --- 滚动内容区域 (计算高度) --- */
  .modal-body-fixed {
    padding: 30rpx 30rpx 0;
    box-sizing: border-box;
    line-height: 1.6;
    color: #666;
    font-size: 26rpx;
  }

  /* --- 协议内容穿透样式 (提升可读性) --- */
  ::v-deep .policy-container {
    padding: 0 10rpx;
    /* 优化：在内容左右增加内边距 */

    h2,
    h3 {
      margin-top: 30rpx;
      margin-bottom: 15rpx;
      color: #333;
    }

    .section-title {
      font-size: 30rpx;
      font-weight: bold;
    }

    p {
      margin-bottom: 25rpx;
      /* 优化：增加段落底部间距 */
      line-height: 1.7;
      /* 优化：增加行高 */
      text-align: justify;
      /* 优化：文本两端对齐 */
    }

    .policy-list {
      padding-left: 40rpx;
      margin-bottom: 20rpx;
    }

    hr {
      border: 0;
      border-top: 1px dashed #eee;
      margin: 15rpx 0;
    }
  }

  /* --- 底部样式 --- */
  .modal-footer {
    padding: 30rpx;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;

    /* 优化：用阴影替代硬边框，营造浮动感 */
    border-top: none;
    box-shadow: 0 -2px 5px rgba(0, 0, 0, 0.05);
    position: relative;
    z-index: 10;
  }

  .checkbox-area {
    margin-bottom: 20rpx;
    width: 100%;
  }

  .agreement-text {
    font-size: 26rpx;
    /* 优化：略微调大字体 */
    color: #666;
    /* 优化：颜色调亮，更清晰 */
    margin-left: 10rpx;
  }

  .confirm-btn {
    width: 100%;
    height: 80rpx;
    line-height: 80rpx;
    border-radius: 40rpx;
    font-size: 28rpx;
    color: #ffffff;
    background-color: #03c161;
    transition: background-color 0.3s;
  }

  .confirm-btn[disabled] {
    background-color: #a4e4c3;
    color: #ffffff;
  }
</style>