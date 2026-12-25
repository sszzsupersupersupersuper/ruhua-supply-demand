const { cloud } = require('../../utils/cloud');
const { wechatLogin, ensureSignedIn } = require('../../utils/auth');
const { getCurrentCity } = require('../../utils/cities');

Page({
    data: {
        authState: 'checking',
        loggingIn: false,
        user: null,
        avatar: '?',
        nick: '未登录',
        city: '',
    },

    onShow() {
        this.restore();
    },

    async restore() {
        const city = getCurrentCity();
        this.setData({ city });
        const session = await ensureSignedIn();
        if (session) {
            this.applyUser(session.user);
            this.setData({ authState: 'signed-in' });
        } else {
            this.setData({ authState: 'signed-out', user: null, avatar: '?', nick: '未登录' });
        }
    },

    applyUser(user) {
        const name = (user && user.name) || '';
        const nick = name || '微信用户';
        this.setData({
            user: user || null,
            nick,
            avatar: nick.charAt(0),
        });
    },

    async onLogin() {
        this.setData({ loggingIn: true });
        try {
            const session = await wechatLogin();
            getApp().resetSession();
            getApp().globalData.user = session ? session.user : null;
            if (session) {
                this.applyUser(session.user);
                this.setData({ authState: 'signed-in' });
            } else {
                this.setData({ authState: 'signed-out' });
            }
        } catch (e) {
            this.setData({ authState: 'signed-out' });
        }
        this.setData({ loggingIn: false });
    },

    async onLogout() {
        await cloud.auth.signOut();
        getApp().resetSession();
        this.setData({ authState: 'signed-out', user: null, avatar: '?', nick: '未登录' });
        wx.showToast({ title: '已退出登录', icon: 'none' });
    },

    goMyPosts() {
        wx.navigateTo({ url: '/pages/my-posts/my-posts' });
    },

    goMyFavorites() {
        wx.navigateTo({ url: '/pages/my-favorites/my-favorites' });
    },

    goCitySelect() {
        wx.navigateTo({ url: '/pages/city-select/city-select' });
    },
});
