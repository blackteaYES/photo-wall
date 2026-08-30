<template>
  <view class="shell">
    <!-- App：加载打包在壳内的相册应用（离线可用），照片源经 ?server= 指向局域网相册服务器 -->
    <!-- #ifdef APP-PLUS -->
    <web-view class="frame" :src="wallSrc" @message="onMessage"></web-view>
    <!-- #endif -->
    <!-- H5：加载发行包内的静态相册应用 -->
    <!-- #ifdef H5 -->
    <web-view class="frame" :src="wallSrc"></web-view>
    <!-- #endif -->
    <!-- 小程序：按决定暂缓——保留说明页，待部署线上后接 web-view -->
    <!-- #ifdef MP-WEIXIN -->
    <view class="mp-tip">
      <text class="mp-line">小程序端暂未提供（现有引擎依赖 DOM，小程序内无法运行）。</text>
      <text class="mp-line">如需小程序：把相册应用部署到 https 线上地址并在公众平台配置业务域名后，</text>
      <text class="mp-line">把本页替换为 web-view 加载该地址即可。</text>
    </view>
    <!-- #endif -->

    <!-- 服务器配置（App/H5）：设置相册服务器地址后，照片与上传均走该服务器 -->
    <!-- #ifdef APP-PLUS || H5 -->
    <view class="gear" :class="{ set: !!server }" @click="configServer" hover-class="gear-hover">
      <text class="gear-txt">⚙</text>
    </view>
    <!-- #endif -->
  </view>
</template>

<script>
export default {
  data() {
    return {
      server: '',
      tick: 0, /* 变更后强制 web-view 重载 */
    }
  },
  computed: {
    wallSrc() {
      // #ifdef APP-PLUS
      const base = '/hybrid/html/wall/index.html'
      // #endif
      // #ifdef H5
      const base = '/static/wall/index.html'
      // #endif
      const q = []
      if (this.server) q.push('server=' + encodeURIComponent(this.server))
      q.push('_t=' + this.tick)
      return base + '?' + q.join('&')
    },
  },
  onLoad() {
    try { this.server = uni.getStorageSync('pwServer') || '' } catch (e) {}
  },
  methods: {
    /* 预留：相册应用内可通过 uni.postMessage 向壳上报事件（分享/原生能力等） */
    onMessage(e) {
      console.log('wall message:', e.detail)
    },
    configServer() {
      const apply = (val) => {
        let v = (val || '').trim()
        if (v && !/^https?:\/\//i.test(v)) v = 'http://' + v
        if (v && !/\/$/.test(v)) v += '/'
        this.server = v
        try { v ? uni.setStorageSync('pwServer', v) : uni.removeStorageSync('pwServer') } catch (e) {}
        this.tick++
        uni.showToast({ title: v ? '已切换服务器' : '已恢复离线模式', icon: 'none' })
      }
      // #ifdef APP-PLUS
      uni.showModal({
        title: '相册服务器',
        content: this.server,
        editable: true,
        placeholderText: '如 192.168.1.5:8137（留空=离线模式）',
        success: (r) => { if (r.confirm) apply(r.content) },
      })
      // #endif
      // #ifdef H5
      const v = window.prompt('相册服务器地址（留空=同源/离线模式）\n如 192.168.1.5:8137', this.server)
      if (v !== null) apply(v)
      // #endif
    },
  }
}
</script>

<style>
.shell {
  width: 100%;
  height: 100%;
  position: relative;
}
.frame {
  width: 100%;
  height: 100%;
  border: none;
}
.mp-tip {
  padding: 48rpx 32rpx;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  color: #e8ebfa;
  font-size: 26rpx;
  line-height: 1.8;
}
/* 右下角小齿轮：避开底部居中的 dock 与右下方的节奏面板 */
.gear {
  position: absolute;
  right: 14rpx;
  bottom: 20rpx;
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 18, 38, 0.55);
  border: 1px solid rgba(174, 189, 255, 0.22);
  backdrop-filter: blur(8px);
  z-index: 999;
}
.gear-hover {
  background: rgba(15, 18, 38, 0.85);
}
.gear-txt {
  font-size: 30rpx;
  color: #e8ebfa;
  opacity: 0.85;
}
.gear.set .gear-txt {
  opacity: 1;
  color: #aebdff;
}
</style>
