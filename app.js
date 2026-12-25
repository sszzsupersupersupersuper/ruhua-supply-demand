try {
    require('@tencent-ai/workbuddy-analytics').init({ applicationId: '__WORKBUDDY_APPLICATION_ID__' });
} catch (_) {}

const { cloud } = require('./utils/cloud');
const { wechatLogin } = require('./utils/auth');

App({
    globalData: {
        appName: '俄华同城供求',
        user: null,
    },

    onLaunch() {
        this.ensureSession();
    },

    // 缓存会话 Promise，避免每页重复静默登录。登录/退出后调用 resetSession 使缓存失效。
    ensureSession() {
        if (!this.sessionPromise) {
            this.sessionPromise = (async () => {
                const { data: session, error } = await cloud.auth.getSession();
                if (error || !session) {
                    try {
                        const s = await wechatLogin();
                        this.globalData.user = s ? s.user : null;
                        return s;
                    } catch (err) {
                        this.globalData.user = null;
                        return null;
                    }
                }
                this.globalData.user = session.user;
                return session;
            })();
        }
        return this.sessionPromise;
    },

    resetSession() {
        this.sessionPromise = null;
        this.globalData.user = null;
    },
});
