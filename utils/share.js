// utils/share.js
export default {
    // 1. 发送给朋友
    onShareAppMessage(res) {
        return {
            title: '搭子派',
            path: '/pages/index/HomeComponent', // 默认分享的页面路径
            // imageUrl: 'https://xxx.com/share.png' // 如果有统一的分享图可以加上
        }
    },
    // 2. 分享到朋友圈
    onShareTimeline() {
        return {
            title: '搭子派',
            path: '/pages/index/HomeComponent'
        }
    }
}