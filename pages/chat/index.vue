<template>
  <view class="container">
    <view class="custom-navbar"
      :style="{ paddingTop: globalData.menuTop + 'px', height: globalData.navBarHeight + 'px' }">
      <view class="nav-content">
        <text class="back-arrow iconfont icon-fanhui" @click="goBack"></text>
        <view class="user-info">
          <template v-if="receiverAvatarPath">
            <image class="avatar" :src="receiverAvatarPath" mode="aspectFill"></image>
          </template>
          <template v-else>
            <view class="avatar-placeholder">
              <text class="iconfont icon-icontouxiang placeholder-icon"></text>
            </view>
          </template>
          <text class="username">{{ opponentName }}</text>
        </view>
      </view>
    </view>

    <scroll-view ref="scollBottom" class="chat-area" :style="{
          top: (globalData.menuTop + globalData.navBarHeight) + 'px',
          bottom: '200rpx'
        }" scroll-y :scroll-into-view="scrollViewId" :scroll-with-animation="true" :show-scrollbar="false">
      <view v-for="msg in messages" :key="msg.id" class="message-item"
        :class="{ 'self': msg.isSelf, 'other': !msg.isSelf }" :id="`msg-${msg.id}`">
        <template>
          <template v-if="msg.isSelf">
            <image v-if="selfAvatar" class="avatar" :src="selfAvatar" mode="aspectFill"></image>
            <view v-else class="avatar-placeholder">
              <text class="iconfont icon-icontouxiang placeholder-icon"></text>
            </view>
          </template>

          <template v-else>
            <image v-if="receiverAvatarPath" class="avatar" :src="receiverAvatarPath" mode="aspectFill"></image>
            <view v-else class="avatar-placeholder">
              <text class="iconfont icon-icontouxiang placeholder-icon"></text>
            </view>
          </template>
        </template>

        <view class="message-content">
          <text class="message-time">{{ msg.isSelf ? 'You ' : '' }}{{ msg.time }}</text>

          <view class="message-bubble">
            <text v-if="msg.type === 'text'" class="text-content">{{ msg.content }}</text>

            <view v-else-if="msg.type === 'image'" class="image-content-wrapper">
              <!-- 🌟 情况1: 审核通过 (mediaSafeStatus === 1) - 正常显示图片 -->
              <image v-if="msg.mediaSafeStatus === 1 && msg.msgPath" :src="msg.msgPath" mode="widthFix"
                class="image-message" @load="onImageLoad(msg.id)" @click="previewChatImage(msg.msgPath)">
              </image>

              <!-- 🌟 情况2: 审核不通过 (mediaSafeStatus === -1) - 显示违规提示 -->
              <view v-else-if="msg.mediaSafeStatus === -1" class="image-violation-chat">
                <view class="violation-content">
                  <text class="violation-text-chat">违规图片</text>
                </view>
              </view>

              <!-- 🌟 情况3: 审核中 (mediaSafeStatus === 0 或 undefined) - 显示审核中提示 -->
              <view v-else class="image-reviewing-chat">
                <view class="reviewing-content">
                  <text class="reviewing-text-chat">图片审核中</text>
                </view>
              </view>

              <view v-if="msg.content" class="image-text-divider"></view>
              <text v-if="msg.content" class="text-content sub-content image-sub-text">{{ msg.content }}</text>
            </view>
          </view>
        </view>
      </view>

      <view id="scroll-bottom-anchor" style="height: 1px;"></view>
    </scroll-view>

    <view class="input-bar" ref="inputBar">
      <view class="input-container">
        <view class="icon-wrapper" @click="openUploadModal">
          <van-icon name="photo-o" custom-class="image-icon" />
        </view>
        <input class="message-input" v-model="inputMessage" placeholder="Message..." @focus="onInputFocus"
          @blur="onInputBlur" />
      </view>
      <view class="send-button-wrapper" @click="sendMessage">
        <text class="send-icon iconfont icon-arrow_fasong_send" style="font-size: 48rpx;"></text>
      </view>
    </view>

    <view class="modal-mask" v-if="showUploadModal" @touchmove.stop.prevent @click="closeUploadModal">
      <view class="upload-modal" @click.stop>
        <view class="modal-header">
          <text class="back-arrow iconfont icon-fanhui" @click="closeUploadModal"></text>
          <text class="header-title">上传图片</text>
        </view>
        <view class="modal-content">
          <view class="upload-photo-area" @click="chooseImage">
            <text v-if="!previewImage">点击上传照片</text>
            <view v-if="previewImage" class="image-preview">
              <image :src="previewImage" mode="aspectFit" class="preview-img"></image>
            </view>
          </view>
          <input class="message-input-modal" v-model="uploadMessage" placeholder="消息 (图片附加文本)" />
          <button class="upload-button" @click="uploadImageAndMessage">上传</button>
        </view>
      </view>
    </view>

  </view>
</template>

<script>
  // 假设 tabbarMixin 包含了获取 globalData 的逻辑
  import {
    tabbarMixin
  } from '../../tabbarMixin.js';
  // 假设这些接口和工具函数已正确导入
  import {
    getAllChatDetail,
    addMsg,
    addImageMsg,
    readChatListMsg
  } from '../../api/chat.js'
  import {
    getUserInfo
  } from '../../utils/storage'; // 假设 getBaseUrl 用于拼接图片路径
  import {
    getToken
  } from '../../utils/token.js'

  // 假设获取后端接口的基础 URL，用于拼接图片路径
  const BASE_URL = 'https://api.dazipal.cn/dazipal'

  export default {
    mixins: [tabbarMixin],
    data() {
      return {
        globalData: {
          navBarHeight: 44,
          menuRight: 0,
          menuTop: 20,
          menuHeight: 32,
        },
        statusBarHeight: '',
        inputMessage: '', // 底部输入框的消息
        showUploadModal: false, // 控制上传弹窗显示
        previewImage: '', // 预览图片的本地路径
        uploadMessage: '', // 上传弹窗中的消息
        scrollViewId: '', // 滚动定位到的元素 ID
        scrollTop: 0, // 新增：用于控制滚动位置
        scrollTimer: null, // 新增：滚动防抖计时器

        // --- 聊天数据 ---
        messages: [], // 消息列表
        selfAvatar: '',
        otherAvatar: '',
        receiverAvatarPath: '',
        // --- 核心状态 ---
        chatId: null, // 当前对话 ID
        currentUserId: null, // 当前登录用户 ID
        opponentName: '加载中...', // 对话对方昵称
        pollingTimer: null, // 轮询计时器
        imageLoadCounter: 0, // 待加载图片的数量
        initialScrollPending: false, // 标记首次加载是否等待图片加载
        isPreviewing: false,
        lastScrollTime: 0 // 新增：记录上次滚动时间，避免频繁滚动
      };
    },
    onLoad(options) {
      this.getInitLogoHeight();
      const userInfo = getUserInfo();
      // console.log('globalData', this.globalData);
      if (userInfo && userInfo.id) {
        this.currentUserId = userInfo.id;
        // 假设 userInfo.avatarPath 存储了用户的头像路径
        const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
          'https://api.dazipal.cn/dazipal'
        this.selfAvatar = `${env}/${userInfo.avatarPath}` || '';
      }

      if (options.id) {
        this.chatId = options.id;
        // 首次加载时，强制滚动
        this.getAllChatDetail(options.id, true);

        // 🌟 新增：添加一个延迟滚动，确保页面加载完成后滚动到底部
        setTimeout(() => {
          this.forceScrollToBottom();
        }, 1000);
      } else {
        uni.showToast({
          title: '缺少对话ID，无法加载',
          icon: 'none'
        });
      }
    },
    onShow() {
      if (this.chatId) {
        this.markAsRead();
        this.startPolling();

        // 🌟 修改：如果是预览图片回来的，不执行滚动
        if (this.isPreviewing) {
          this.isPreviewing = false; // 重置状态，但不执行下面的滚动
          return;
        }

        this.$nextTick(() => {
          setTimeout(() => {
            this.scrollToBottom()
          }, 1000)
        })
      }
    },
    onHide() {
      // 页面隐藏时清除轮询
      this.stopPolling();
    },
    onUnload() {
      // 页面卸载时清除轮询
      this.stopPolling();
    },
    methods: {
      goBack() {
        this.$store.dispatch('chat/fetchUnreadCount');
        uni.navigateBack();
      },

      // --- 轮询逻辑 ---
      stopPolling() {
        if (this.pollingTimer) {
          clearInterval(this.pollingTimer);
          this.pollingTimer = null;
        }
      },
      startPolling() {
        this.stopPolling();
        // 进页面立即执行一次已读（用户体验快）
        this.markAsRead();

        this.pollingTimer = setInterval(() => {
          this.getAllChatDetail(this.chatId, false);
        }, 5000);
      },
      // 新增一个专门标记已读的方法
      async markAsRead() {
        if (!this.chatId) return;
        try {
          await readChatListMsg({
            chatId: this.chatId
          });
          // 同时更新全局 Vuex 中的未读数，让 Tabbar 的红点立即消失或减少
          this.$store.dispatch('chat/fetchUnreadCount');
        } catch (e) {
          console.error('标记已读失败', e);
        }
      },
      /**
       * 核心方法：获取聊天详情并处理消息列表
       * @param {string|number} id 对话 ID
       * @param {boolean} shouldScroll 是否在加载完毕后强制滚动
       */
      async getAllChatDetail(id, shouldScroll = false) {
        if (!id || !this.currentUserId) return;

        try {
          const {
            data
          } = await getAllChatDetail({
            id
          });

          // 1. 更新对话信息 (从 data 结构中获取对方昵称和头像)
          if (data) {
            const isCurrentUserCaller = data.callerId == this.currentUserId;
            const env = process.env.NODE_ENV === 'production' ? 'https://api.dazipal.cn/dazipal' :
              'https://api.dazipal.cn/dazipal'
            this.opponentName = isCurrentUserCaller ? data.receiver || '未知用户' : data.caller || '未知用户';

            let opponentAvatarRelativePath;
            if (isCurrentUserCaller) {
              opponentAvatarRelativePath = data.receiverAvatarPath;
            } else {
              opponentAvatarRelativePath = data.callerAvatarPath;
            }

            if (opponentAvatarRelativePath) {
              this.receiverAvatarPath = env + opponentAvatarRelativePath.replace(/^\/resources/, '/resources');
            } else {
              this.receiverAvatarPath = '';
            }
          }

          // 记录旧消息数量，用于判断是否有新消息需要滚动
          const oldMessageCount = this.messages.length;

          // 2. 转换并比对消息列表
          const msgListFromServer = data.msgList || [];
          const newMessages = msgListFromServer.map(msg => {
            const isSelf = msg.ownerId === this.currentUserId;

            // 确定消息类型：1是图片，0是文字
            const isImage = msg.msgType === 1 || (msg.msgType === undefined && msg.msgPath);
            const type = isImage ? 'image' : 'text';

            // 转换时间戳 (假设 createTime 是秒级时间戳)
            const dateObj = new Date(msg.createTime * 1000);

            // 生成格式如：12/26 05:41pm
            const time = dateObj.toLocaleString('en-US', {
              year: '2-digit',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
            }).replace(',', '').toLowerCase();

            let content = msg.msgContent;
            let msgPath = msg.msgPath;

            // 🌟 新增：获取图片审核状态
            const mediaSafeStatus = msg.mediaSafeStatus || 0;

            if (type === 'image') {
              let relativePath = msgPath || content;
              // 🌟 修改：只有审核通过 (mediaSafeStatus === 1) 才拼接完整路径
              if (mediaSafeStatus === 1 && relativePath && !relativePath.startsWith('http')) {
                msgPath = BASE_URL + relativePath.replace(/^\/resources/, '/resources');
                if (!msgPath) {
                  content = msgPath;
                }
              } else {
                // 审核中或违规，不设置真实路径
                msgPath = '';
              }
            }

            return {
              id: msg.id,
              type: type,
              content: content,
              msgPath: msgPath,
              mediaSafeStatus: mediaSafeStatus, // 🌟 新增：保存审核状态
              subContent: '',
              time: time,
              isSelf: isSelf,
            };
          });

          // 3. 更新并滚动
          this.messages = newMessages;
          // 🌟 【核心优化】判断是否有新消息到达 (长度不同即为新消息)
          const hasNewMessage = newMessages.length > oldMessageCount;

          // 如果是首次加载 (shouldScroll) 或有新消息 (hasNewMessage)，则滚动到底部
          if (shouldScroll || hasNewMessage) {
            const imageCount = newMessages.filter(m => m.type === 'image').length;

            // 判断新到达的消息中，是否有图片
            // 这里的逻辑是：只关注新增的消息是否是图片。因为 `newMessages` 是完整的列表，
            // 我们只能简单统计总图片数，但通过 shouldScroll 来区分场景更重要。

            if (shouldScroll) {
              // 场景 A: 首次加载或用户发送消息成功后拉取（shouldScroll=true）

              if (imageCount > 0) {
                // 如果包含图片，启动加载监听机制
                this.imageLoadCounter = imageCount;
                this.initialScrollPending = true; // 标记等待图片加载完成
              } else {
                // 纯文本消息，使用防抖滚动
                setTimeout(() => {
                  this.debounceScrollToBottom();
                }, 1000);
              }
            } else if (hasNewMessage) {
              // 场景 B: 轮询拉取到新消息（shouldScroll=false, hasNewMessage=true）

              // 轮询拉取到的新消息，我们不能像场景 A 那样等待所有图片加载，
              // 否则如果对方发了多张图片，滚动会延迟太久。
              // 最好的做法是延迟一小段时间，给图片足够的时间渲染，然后滚动。

              let scrollDelay = 50; // 文本消息的延迟

              // 检查新增的消息中是否包含图片，如果是，增加延迟
              // 简单判断新列表和旧列表中图片数量是否有差异，或者新列表的最后一条是图片
              const lastMessage = newMessages[newMessages.length - 1];
              if (lastMessage && lastMessage.type === 'image') {
                scrollDelay = 500; // 如果最新消息是图片，给予 500ms 渲染时间
              }
              const hasNewMessage = newMessages.length > oldMessageCount;
              if (hasNewMessage) {
                this.markAsRead();
              }
              setTimeout(() => {
                this.debounceScrollToBottom();
              }, scrollDelay);
            }
          }
        } catch (error) {
          console.error('获取聊天详情失败:', error);
        }
      },
      onImageLoad(msgId) {
        // console.log('图片加载完成，msgId:', msgId, 'imageLoadCounter:', this.imageLoadCounter, 'initialScrollPending:', this.initialScrollPending);

        // 1. 处理首次加载/轮询拉取多张图片时的滚动
        if (this.initialScrollPending && this.imageLoadCounter > 0) {
          this.imageLoadCounter--;

          if (this.imageLoadCounter === 0) {
            this.initialScrollPending = false; // 重置状态

            // 延迟一小段时间，确保布局引擎更新高度
            // setTimeout(() => {
            //   console.log('首次加载/轮询图片全部加载完成，执行滚动');
            //   this.scrollToBottom();
            // }, 50);
          }
          return; // 处理完首次/轮询逻辑后返回
        }

        // 2. 🌟 【关键修改】处理用户发送单个图片后的立即滚动
        // 我们只关心刚刚发送的最后一条消息
        const lastMsg = this.messages[this.messages.length - 1];

        // 检查：
        // a. 是不是图片消息
        // b. 是不是刚刚添加到列表的 (我们假设它有 isSending: true 或 id 最接近 Date.now())
        //    由于您使用 Date.now() 作为临时 ID，我们可以简单地检查当前加载的图片是否为最后一条消息
        // if (lastMsg && lastMsg.type === 'image' && lastMsg.id === msgId) {
        //   // 这是用户刚刚发送的图片，加载完成后执行滚动
        //   // console.log('用户发送的图片加载完成，执行滚动，msgId:', msgId);
        //   setTimeout(() => {
        //     this.debounceScrollToBottom();
        //   }, 100);
        // }

        // 3. 🌟 【新增】如果以上条件都不满足，但 imageLoadCounter > 0，也执行滚动
        // 这可以处理一些边缘情况
        if (this.imageLoadCounter > 0) {
          this.imageLoadCounter--;
          if (this.imageLoadCounter === 0) {
            // setTimeout(() => {
            //   console.log('边缘情况：图片加载完成，执行滚动');
            //   this.debounceScrollToBottom();
            // }, 50);
          }
        }
      },

      // 🌟 新增：防抖滚动方法
      debounceScrollToBottom() {
        const now = Date.now();
        // 避免500ms内重复滚动
        if (now - this.lastScrollTime < 500) {
          return;
        }

        this.lastScrollTime = now;

        // 清除之前的计时器
        if (this.scrollTimer) {
          clearTimeout(this.scrollTimer);
        }

        // 设置新的计时器
        this.scrollTimer = setTimeout(() => {
          this.scrollToBottom();
        }, 100);
      },

      // 🌟 新增：强制滚动到底部（无防抖）
      forceScrollToBottom() {
        // 清除之前的计时器
        if (this.scrollTimer) {
          clearTimeout(this.scrollTimer);
          this.scrollTimer = null;
        }

        this.scrollToBottom();
      },

      // 自动滚动到底部
      scrollToBottom() {
        // 目标 ID 总是最后一个消息的 ID
        const targetId = 'scroll-bottom-anchor';
        this.scrollViewId = ''; // 重置 ID 以强制刷新
        this.$nextTick(() => {
          this.scrollViewId = targetId;
        });
      },

      // 临时添加消息到 UI (用于发送后立即展示)
      addMessageToUI(type, content, isSelf, subContent = '') {
        // 使用当前时间戳作为临时 ID (接口返回后会被覆盖)
        const newId = Date.now();
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit'
        }).replace(' ', '').toLowerCase();

        const newMessage = {
          id: newId,
          type: type,
          content: content,
          msgPath: content, // 🌟 【图片新增】将 content (本地路径) 赋值给 msgPath, 确保模板能显示
          subContent: subContent,
          time: timeString,
          isSelf: isSelf,
          isSending: true, // 标记为发送中
        };
        this.messages.push(newMessage);

        // 检查是否为图片，如果是，手动启动 onImageLoad 机制
        if (type === 'image') {
          // 🌟 【关键修改】发送图片时，将 imageLoadCounter 设置为 1，
          // 并且设置 initialScrollPending 为 true，强制 onImageLoad 机制等待这唯一一张图片加载完成。
          this.imageLoadCounter = 1;
          this.initialScrollPending = true;
          // 不调用 scrollToBottom()，等待 onImageLoad 来触发
        } else {
          // 文本消息，使用防抖滚动
          setTimeout(() => {
            this.debounceScrollToBottom();
          }, 50);
        }

        return newMessage;
      },

      // --- 发送文本消息 ---
      async sendMessage() {
        const content = this.inputMessage.trim();
        if (content === '' || !this.chatId) {
          uni.showToast({
            title: '不能发送空消息或对话ID缺失',
            icon: 'none'
          });
          return;
        }

        // 1. 本地 UI 立即显示
        this.addMessageToUI('text', content, true);
        this.inputMessage = '';

        try {
          // 2. 调用接口：/chat/msg/add
          await addMsg({
            chatId: this.chatId,
            msgContent: content // 消息内容
          });

          // 3. 成功后，强制拉取最新列表，更新消息 ID 和状态
          this.getAllChatDetail(this.chatId, true);

        } catch (e) {
          uni.showToast({
            title: '消息发送失败',
            icon: 'none'
          });
          // 轮询会继续尝试拉取，不用担心丢失
        }
      },

      // --- 图片上传弹窗交互 ---
      openUploadModal() {
        this.showUploadModal = true;
      },
      closeUploadModal() {
        this.showUploadModal = false;
        this.previewImage = '';
        this.uploadMessage = '';
      },
      chooseImage() {
        uni.chooseImage({
          count: 1,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: (res) => {
            // console.log('res', res);
            this.previewImage = res.tempFilePaths[0];
          },
          fail: (err) => {
            console.log('选择图片失败', err);
          }
        });
      },

      // --- 上传图片并发送 ---
      async uploadImageAndMessage() {
        if (!this.previewImage || !this.chatId) {
          uni.showToast({
            title: '请先选择照片或对话ID缺失',
            icon: 'none'
          });
          return;
        }

        uni.showLoading({
          title: '发送中...'
        });

        // 1. 本地 UI 立即显示 (使用本地路径作为 content)
        this.addMessageToUI('image', this.previewImage, true, this.uploadMessage.trim());
        // console.log('chatId', this.chatId);
        try {
          // 2. 调用接口：/chat/msg/add/image (使用 uni.uploadFile)
          // 假设 BASE_URL 是 'https://api.dazipal.cn/dazipal'
          // ⚠️ 注意：uni.uploadFile 的 URL 必须是完整的 HTTPS 地址
          const env = process.env.NODE_ENV === 'production' ? require('../../utils/prod.env') : require(
            '../../utils/dev.env')
          const fullUrl = env.API_BASE_URL + '/chat/msg/add/image';
          const token = getToken(); // 确保 getToken 是同步获取

          const uploadRes = await uni.uploadFile({
            url: fullUrl,
            filePath: this.previewImage,
            name: 'file',
            formData: {
              chatId: this.chatId.toString(), // 🌟 确保 chatId 字段是字符串格式，避免类型问题
              msgContent: this.uploadMessage
            },
            header: {
              'Content-Type': 'multipart/form-data',
              // 🌟 确保 Authorization 格式正确，并且 token 存在
              'Authorization': `Bearer ${token}`
            }
          });
          // 🌟 【关键修改】处理 uni.uploadFile 的返回值
          if (uploadRes.statusCode === 200) {
            let responseData = uploadRes.data;
            this.$nextTick(() => {
              this.debounceScrollToBottom();
            });
            // 尝试将返回的字符串解析为 JSON 对象
            try {
              // responseData = JSON.parse(responseData);
            } catch (e) {
              console.error('返回数据解析失败，返回的原始数据不是有效的 JSON 字符串:', uploadRes.data);
              uni.showToast({
                title: '图片发送失败：返回数据格式错误',
                icon: 'none'
              });
              return;
            }

            // 检查业务 code (假设成功 code 是 200)
            if (responseData.code === 200) {
              // console.log('图片发送成功', responseData.data);
              // 可以在这里处理成功后的消息数据 responseData.data.id 等
              uni.showToast({
                title: '图片发送成功',
                icon: 'success'
              });
              this.$nextTick(() => {
                this.debounceScrollToBottom();
              });
              // ... (后续成功处理逻辑)
            } else {
              // 业务逻辑失败
              // console.error('图片发送失败 (业务错误):', responseData.msg);
              // uni.showToast({
              //   title: responseData.msg || '图片发送失败',
              //   icon: 'none'
              // });
            }

          } else {
            // HTTP 状态码非 200
            // console.error('图片上传失败 (HTTP 错误):', uploadRes.statusCode);
            uni.showToast({
              title: `图片上传失败：HTTP ${uploadRes.statusCode}`,
              icon: 'none'
            });
          }
          uni.hideLoading();

          // 3. 成功后，强制拉取最新列表，更新消息 ID、URL 和状态
          this.closeUploadModal();
          this.getAllChatDetail(this.chatId, true);

        } catch (e) {
          uni.hideLoading();
          uni.showToast({
            title: '图片发送失败',
            icon: 'none'
          });
          console.error('上传图片失败', e);
        }
      },

      // 聊天中的图片预览
      previewChatImage(url) {
        this.isPreviewing = true;
        uni.previewImage({
          urls: [url],
          current: url
        });
      },

      // 键盘弹起时滚动到底部
      onInputFocus(e) {
        this.$nextTick(() => {
          this.debounceScrollToBottom();
        });
      },
      onInputBlur() {
        // 键盘收起
      },

      // 假设这个方法用于获取导航栏高度，以便计算聊天区域的 top 值
      getInitLogoHeight() {
        // 模拟获取系统信息和导航栏高度
        const systemInfo = uni.getSystemInfoSync();
        const menuButtonInfo = uni.getMenuButtonBoundingClientRect();

        const statusBarHeight = systemInfo.statusBarHeight || 20;
        const navBarHeight = 44; // 默认值，iPhone 44px, Android 48px

        this.globalData.menuTop = statusBarHeight;
        this.globalData.navBarHeight = navBarHeight;
      }
    }
  };
</script>

<style lang="less" scoped>
  @primary-red: #ff7584; // 模仿发送按钮和上传按钮的颜色
  @input-border-radius: 40rpx;
  @input-height: 90rpx;
  @nav-height: 90rpx; // 顶部导航栏内容高度

  .container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background-color: #f8f8f8;
  }

  /* --- 顶部导航栏样式 (模仿图二) --- */
  .custom-navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    background-color: #ffffff;
    border-bottom: 1rpx solid #eee;

    .nav-content {
      display: flex;
      align-items: center;
      padding: 8rpx 30rpx 0;
    }

    .back-arrow {
      font-size: 50rpx;
      font-weight: bold;
      color: #333;
      padding-right: 20rpx;
    }

    .user-info {
      display: flex;
      align-items: center;

      /* 占位色 */
      .avatar-placeholder {
        width: 60rpx;
        height: 60rpx;
        margin-right: 15rpx;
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
          font-size: 24rpx;
          color: #c6c3bd;
        }
      }
    }

    .avatar {
      width: 60rpx;
      height: 60rpx;
      border-radius: 50%;
      margin-right: 15rpx;
      background-color: #ccc;

    }

    .username {
      font-size: 34rpx;
      font-weight: bold;
      color: #333;
      overflow: hidden;
      width: 280rpx;
      white-space: nowrap;
      /* 2. 强制文本不换行 */
      text-overflow: ellipsis;
      /* 3. 在溢出时显示省略号 */
    }
  }

  /* --- 底部输入框样式 (模仿图二) --- */
  .input-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    padding: 40rpx 20rpx 0;
    height: 200rpx !important;
    background-color: #ffffff;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
    box-sizing: border-box;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    /* 适配底部安全区 */

    .input-container {
      flex: 1;
      display: flex;
      align-items: center;
      background-color: #f7f7f7;
      border: 2rpx solid #ccc;
      border-radius: 20rpx;
      padding: 0 15rpx;
      height: 90rpx;
    }

    // 🌟 修正：直接写 .icon-wrapper
    .icon-wrapper {
      padding: 0 15rpx; // 增大 padding 确保可见
      height: 100%; // 继承 input-container 的高度
      display: flex;
      align-items: center;

      ::v-deep .image-icon {
        font-size: 45rpx; // 稍微增大尺寸
        color: #999; // 确保颜色不是白色
      }
    }

    .message-input {
      flex: 1;
      padding: 0 10rpx;
      font-size: 28rpx;
      height: 100%;
    }

    .send-button-wrapper {
      width: @input-height;
      height: @input-height;
      border-radius: 50%;
      background-color: @primary-red;
      display: flex;
      justify-content: center;
      align-items: center;
      margin-left: 15rpx;

      .send-icon {
        font-size: 40rpx;
        color: #ffffff;
        transform: rotate(45deg);
        /* 使箭头看起来像纸飞机 */
        margin-top: -5rpx;
      }
    }
  }

  // 聊天页面 - 图片审核中样式
  .image-reviewing-chat {
    min-width: 240rpx;
    min-height: 160rpx;
    background-color: #f5f5f5;
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    justify-content: center;

    .reviewing-content {
      text-align: center;
      padding: 20rpx;

      .reviewing-text-chat {
        color: #999;
        font-size: 28rpx;
      }
    }
  }

  // 聊天页面 - 图片违规样式
  .image-violation-chat {
    min-width: 240rpx;
    min-height: 160rpx;
    background-color: #fff5f5;
    border: 2rpx solid #ffcccc;
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    justify-content: center;

    .violation-content {
      text-align: center;
      padding: 20rpx;

      .warning-icon-wrapper {
        margin-bottom: 10rpx;

        .warning-icon-css {
          font-size: 48rpx;
        }
      }

      .violation-text-chat {
        color: #ff4444;
        font-size: 28rpx;
        font-weight: bold;
      }
    }
  }

  // 原有的图片消息样式可能需要调整
  .image-message {
    max-width: 500rpx;
    border-radius: 12rpx;
  }

  .image-text-divider {
    height: 1rpx;
    background-color: rgba(0, 0, 0, 0.1);
    margin: 16rpx 0;
  }

  .image-sub-text {
    display: block;
    margin-top: 12rpx;
    color: #333;
  }

  // 🌟 新增：本人发送的图片带文字时，文字显示为白色
  .message-item.self .image-sub-text {
    color: #fff;
  }

  /* --- 图片上传弹窗样式 (模仿图一) --- */
  .modal-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 200;
  }

  .upload-modal {
    width: 90%;
    max-width: 600rpx;
    background-color: #ffffff;
    border-radius: 20rpx;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: center;
    padding: 20rpx 30rpx;
    border-bottom: 1rpx solid #eee;

    .back-arrow {
      font-size: 40rpx;
      font-weight: bold;
      color: #333;
      padding-right: 30rpx;
    }

    .header-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #333;
    }
  }

  .modal-content {
    padding: 40rpx 30rpx;
  }

  .upload-photo-area {
    height: 300rpx;
    background-color: #f7f7f7;
    border-radius: 10rpx;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    font-size: 32rpx;
    color: #999;
    margin-bottom: 30rpx;
    overflow: hidden;
    position: relative;

    .image-preview {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;

      .preview-img {
        width: 100%;
        height: 100%;
      }
    }
  }

  .message-input-modal {
    height: 80rpx;
    border: 1rpx solid #ddd;
    border-radius: 10rpx;
    padding: 0 20rpx;
    font-size: 30rpx;
    margin-bottom: 40rpx;
  }

  .upload-button {
    background-color: @primary-red;
    color: #ffffff;
    font-size: 34rpx;
    height: 90rpx;
    line-height: 90rpx;
    border-radius: 45rpx;
  }

  /* --- 聊天内容区域 --- */
  .chat-area {
    position: fixed;
    left: 0;
    right: 0;
    background-color: #f7f7f7;
    padding: 0rpx 30rpx 0;
    margin-top: 20rpx;
    box-sizing: border-box;
    /* 移除 overflow-y: auto，因为 scroll-view 会处理滚动 */

    /* 隐藏滚动条 - 针对不同平台的兼容性 */
    ::-webkit-scrollbar {
      display: none;
      width: 0;
      height: 0;
      color: transparent;
    }

    /* 针对微信小程序 */
    /deep/ ::-webkit-scrollbar {
      display: none;
    }
  }

  /* --- 单条消息样式 --- */
  .message-item {
    display: flex;
    margin-bottom: 30rpx;
    align-items: flex-start;

    .avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      background-color: #ffefe8;
    }

    /* 占位色 */
    .avatar-placeholder {
      width: 80rpx;
      height: 80rpx;
      margin-right: 15rpx;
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
        font-size: 32rpx;
        color: #c6c3bd;
      }
    }
  }

  .message-content {
    display: flex;
    flex-direction: column;
    max-width: 60%;
  }

  .message-time {
    font-size: 24rpx;
    color: #999;
    margin-bottom: 10rpx;
  }

  .message-bubble {
    padding: 20rpx 30rpx !important;
    border-radius: 40rpx;
    line-height: 1.4;
    // 🌟 移除 display: inline-block; 推荐使用 block 配合 max-width
    display: block;

    // 🌟 新增/确保：设置最大宽度，防止气泡无限延伸，强制文本换行
    max-width: 500rpx;
    /* 根据实际设计调整此值，通常是父容器的 70%-80% */

    box-shadow: 0 1rpx 3rpx rgba(0, 0, 0, 0.05);
    background-color: #ffffff;
    color: #333;

    // 🌟 关键：确保文本和长单词可以自动换行
    word-wrap: break-word;
    /* 兼容性写法 */
    overflow-wrap: break-word;
    /* 标准写法 */
    white-space: pre-wrap;
    /* 允许保留空白符，但会强制换行 */
  }

  /* --- 自己的消息 (靠右，图中的红色/图片气泡) --- */
  .message-item.self {
    justify-content: flex-end;

    .avatar {
      order: 2; // 头像在右
      margin-left: 20rpx;
    }

    .message-content {
      order: 1; // 内容在左
      align-items: flex-end;
    }

    .message-time {
      margin-right: 15rpx;
    }

    .message-bubble {
      background-color: #f56c6c;
      /* 默认红色背景 */
      color: #fff;
      border-top-right-radius: 8rpx; // 自己的气泡，右上方小圆角
      border-top-left-radius: 40rpx;
      border-bottom-left-radius: 40rpx;
      border-bottom-right-radius: 40rpx;
    }
  }

  /* --- 对方的消息 (靠左) --- */
  .message-item.other {
    justify-content: flex-start;

    .avatar {
      order: 1; // 头像在左
      margin-right: 20rpx;
    }

    .message-content {
      order: 2; // 内容在右
      align-items: flex-start;
    }

    .message-time {
      margin-left: 15rpx;
    }

    .message-bubble {
      border-top-left-radius: 8rpx; // 对方的气泡，左上方小圆角
      border-top-right-radius: 40rpx;
      border-bottom-left-radius: 40rpx;
      border-bottom-right-radius: 40rpx;
    }
  }

  /* --- 图片消息特殊处理 (清除 padding 让图片占满气泡) --- */
  .image-message {
    width: 400rpx; // 图片固定宽度，保持与图示接近
    height: auto;
    margin-bottom: 10rpx;
    display: block;
  }

  // 确保图片消息气泡的 padding 为 0，并继承圆角
  .message-item .message-bubble:has(.image-message) {
    padding: 0;
    overflow: hidden;
    background-color: transparent; // 图片消息背景色通常由图片本身决定
    box-shadow: none; // 清除图片气泡的阴影
  }

  // 自己的图片消息，应用红色背景，清除 padding
  .message-item.self .message-bubble:has(.image-message) {
    background-color: #f56c6c;
    border-radius: 40rpx; // 图片消息自己手动设置圆角
    overflow: hidden;
  }

  .message-item.other .message-bubble:has(.image-message) {
    background-color: #fff;
    border-radius: 40rpx; // 图片消息自己手动设置圆角
    overflow: hidden;
  }
</style>