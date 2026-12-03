<template>
  <view class="filter-mask" :style="{
    bottom: bottom + 'px'
  }" v-if="show" @touchmove.stop.prevent="() => {}">
    <view class="filter-dialog">

      <view class="dialog-header">
        <text class="header-title">分类</text>
        <view class="close-icon" @click="handleClose">
          <van-icon name="cross" custom-class="close-char" />
        </view>
      </view>

      <scroll-view scroll-y class="dialog-content">

        <view class="filter-section">
          <text class="section-title">兴趣</text>
          <view class="tags-container">
            <view v-for="(tag, index) in localTags" :key="index" :class="['interest-tag', { 'active': tag.active }]"
              @click="toggleTag(index)">
              {{ tag.name }}
            </view>
          </view>
        </view>

        <view class="filter-section">
          <text class="section-title">位置</text>
          <input class="input-field" type="text" placeholder="Type here..." v-model="form.location" />
        </view>

        <view class="filter-section">
          <text class="section-title">日期</text>
          <picker mode="date" fields="month" :value="form.date" @change="bindDateChange">
            <view class="date-picker-input">
              <text>{{ form.date ? form.date : '选择月份' }}</text>
              <van-icon name="arrow-down" custom-class="arrowDown" />
            </view>
          </picker>
        </view>

        <view class="filter-section">
          <text class="section-title">Keywords</text>
          <input class="input-field" type="text" placeholder="Type here..." v-model="form.keywords" />
        </view>

        <view class="filter-section">
          <text class="section-title">分类</text>
          <view class="sort-options">
            <view :class="['sort-tag', { 'active': form.sort === 'new' }]" @click="form.sort = 'new'">
              从新到老
            </view>
            <view :class="['sort-tag', { 'active': form.sort === 'old' }]" @click="form.sort = 'old'">
              从老到新
            </view>
          </view>
        </view>

      </scroll-view>

      <view class="dialog-footer">
        <view class="footer-button clear-button" @click="handleClear">
          Clear
        </view>
        <button class="footer-button save-button" @click="handleSave">Save</button>
      </view>

    </view>
  </view>
</template>

<script>
  export default {
    props: {
      show: { // 控制弹窗是否显示
        type: Boolean,
        default: false
      },
      interestData: { // 从父组件接收的兴趣标签原始数据
        type: Array,
        default: () => []
      },
      bottom: {
        type: [String, Number],
        default: false
      }
    },
    data() {
      return {
        form: {
          location: '',
          date: '', // 格式为 YYYY-MM
          keywords: '',
          sort: 'new' // 默认从新到老
        },
        // 存储本地可操作的标签状态
        localTags: []
      };
    },
    watch: {
      // 当弹窗打开时，初始化标签状态
      show(val) {
        if (val) {
          // 深度复制标签，防止修改 prop
          this.localTags = this.interestData.map(tag => ({
            ...tag,
            active: false // 默认全部未选中
          }));
        }
      }
    },
    computed: {
      /**
       * 计算选中的兴趣标签的位掩码 (Bitmask) 值，用于提交给后端 interests 字段。
       * 根据文档 Bit N = 2^N。
       */
      interestsValue() {
        return this.localTags
          .filter(tag => tag.active)
          .reduce((total, tag) => {
            // tag.value 假设就是文档中的 Bit 0, 1, 2...
            // ⚠️ 确保在主组件传递给 filterDialog 的 interestTags 中包含了 value 字段 (0-10)
            return total + (1 << tag.value);
          }, 0);
      }
    },
    methods: {
      handleClose() {
        this.$emit('close'); // 通知父组件关闭弹窗
      },
      toggleTag(index) {
        this.localTags[index].active = !this.localTags[index].active;
      },
      bindDateChange(e) {
        this.form.date = e.detail.value; // e.detail.value 是 YYYY-MM
      },
      handleClear() {
        // 清空所有筛选条件
        this.form = {
          location: '',
          date: '',
          keywords: '',
          sort: 'new'
        };
        // 取消所有标签选择
        this.localTags.forEach(tag => {
          tag.active = false;
        });
        this.handleClose()
      },
      handleSave() {
        // 收集最终的筛选数据
        const finalFilterData = {
          // 后端查询字段 (参考 push/list API)
          interests: this.interestsValue,
          pushAddress: this.form.location.trim(),
          keywords: this.form.keywords.trim(),
          // ⚠️ beginTime/endTime 字段需要根据 form.date (YYYY-MM) 计算
          // 假设只需传月份，后端处理日期范围
          filterMonth: this.form.date,
          // 其他字段...
          sort: this.form.sort,
        };
        // console.log('✅ 筛选表单数据:', finalFilterData); 
        this.$emit('save-filter', finalFilterData); // 将数据传给父组件处理
        this.handleClear()
      }
    }
  };
</script>

<style lang="scss" scoped>
  /* 核心单位使用 rpx */

  .filter-mask {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background-color: rgba(0, 0, 0, 0.4);
    z-index: 999;
    display: flex;
    justify-content: center;
    align-items: flex-end;
    /* 使弹窗从底部弹出 */
  }

  .filter-dialog {
    width: 100vw;
    max-height: 80vh;
    background-color: #ffffff;
    border-top-left-radius: 40rpx;
    border-top-right-radius: 40rpx;
    display: flex;
    flex-direction: column;
  }

  .dialog-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 50rpx 20rpx 30rpx;
  }

  .header-title {
    font-size: 40rpx;
    font-weight: bold;
  }

  .close-icon {
    width: 50rpx;
    height: 50rpx;
    background-color: #fe6a6b;
    border-radius: 20rpx;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  ::v-deep .close-char {
    color: #fff;
    font-size: 40rpx;
    line-height: 1;
  }

  .dialog-content {
    flex: 1;
    padding: 0 20rpx;
    overflow-y: auto;
    box-sizing: border-box;
  }

  ::v-deep .arrowDown {
    font-size: 28rpx;
    color: #808080;
  }

  .section-title {
    font-size: 28rpx;
    font-weight: bold;
  }

  /* 兴趣标签样式 */
  .tags-container {
    display: flex;
    flex-wrap: wrap;
    gap: 20rpx;
    /* 标签之间的间距 */
    margin: 25rpx 0;
  }

  .interest-tag {
    padding: 12rpx 20rpx;
    background-color: #fff3f1;
    border-radius: 30rpx;
    color: #666;
    font-size: 26rpx;
    border: 1rpx solid #fff3f1;
    transition: all 0.2s;
  }

  .interest-tag.active {
    background-color: #fe6a6b;
    /* 红色系背景 */
    color: #ffffff;
    border-color: #fe6a6b;
  }

  /* 输入框和日期选择器样式 */
  .input-field,
  .date-picker-input {
    width: 100%;
    height: 80rpx;
    margin: 20rpx 0;
    padding: 0 30rpx;
    border: 1rpx solid #e5e5e5;
    border-radius: 40rpx;
    font-size: 30rpx;
    box-sizing: border-box;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .date-picker-input {
    color: #333;
  }

  /* 排序标签样式 */
  .sort-options {
    margin-top: 25rpx;
    display: flex;
    gap: 20rpx;
  }

  .sort-tag {
    padding: 15rpx 12rpx;
    background-color: #fff3f1;
    border-radius: 30rpx;
    color: #666;
    font-size: 24rpx;
    border: 1rpx solid #fff3f1;
    transition: all 0.2s;
  }

  .sort-tag.active {
    background-color: #fe6a6b;
    /* 主色调红色 */
    color: #ffffff;
    border-color: #fe6a6b;
  }

  /* 底部按钮组 */
  .dialog-footer {
    display: flex;
    padding: 30rpx 20rpx 80rpx;
    gap: 30rpx;
  }

  /* 核心：确保 footer-button 的样式适用于 <view> 和 <button> */
  .footer-button {
    flex: 1;
    height: 80rpx;
    line-height: 80rpx;
    /* 使文本垂直居中 */
    font-size: 32rpx;
    border-radius: 40rpx;
    text-align: center;
    /* 确保 <view> 元素具有按钮的视觉效果 */
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .clear-button {
    /* 移除 <button> 自带的 flex/justify/center，改为使用 footer-button 的 */
    background-color: #ffffff;
    color: #666;
    height: 76rpx;
    line-height: 76rpx;
    /* 🚀 关键修改：直接设置边框，不再依赖 button 的默认样式 */
    border: 2rpx solid #e5e5e5;
  }

  .save-button {
    background-color: #ff0000;
    color: #ffffff;
    border: none;
    /* 确保 button 标签没有边框，或使用 1rpx solid #ff0000 */
  }
</style>
