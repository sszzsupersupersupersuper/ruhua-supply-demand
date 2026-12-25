const store = require('../../utils/store');
const { wechatLogin, ensureSignedIn } = require('../../utils/auth');
const { TYPE_LABEL } = require('../../utils/cities');
const { formatRelativeTime, formatDate } = require('../../utils/format');

Page({
    data: {
        id: null,
        loading: true,
        error: '',
        signedIn: false,
        post: null,
        isFavorited: false,
        favoriting: false,
        messages: [],
        msgContent: '',
        msgSubmitting: false,
    },

    onLoad(options) {
        this.setData({ id: options.id ? Number(options.id) : null });
    },

    onShow() {
        this.restore();
    },

    async restore() {
        if (!this.data.id) {
            this.setData({ loading: false, error: '缺少帖子信息' });
            return;
        }
        const session = await ensureSignedIn();
        this._uid = session && session.user ? session.user.id : null;
        this.setData({ signedIn: !!session });
        await this.loadPost();
    },

    async loadPost() {
        this.setData({ loading: true, error: '' });
        const res = await store.getPost(this.data.id);
        if (res.error || !res.data) {
            this.setData({ loading: false, error: store.errMessage(res.error, '帖子不存在或已删除') });
            return;
        }
        const p = res.data;
        const urls = await store.signImages(p.images || []);
        let isFavorited = false;
        if (this.data.signedIn) {
            const ids = await store.listFavoritePostIds();
            isFavorited = ids.indexOf(this.data.id) >= 0;
        }
        this.setData({
            loading: false,
            post: {
                id: p.id,
                title: p.title,
                detail: p.detail,
                category: p.category,
                city: p.city,
                type: p.type,
                typeLabel: TYPE_LABEL[p.type] || '',
                time: formatRelativeTime(p.created_at),
                date: formatDate(p.created_at),
                ownerName: p.owner_name || '俄华用户',
                images: urls,
                wechat: p.wechat || '',
                hasWechat: !!p.wechat,
            },
            isFavorited,
        });
        await this.loadMessages();
    },

    async loadMessages() {
        const res = await store.listMessages(this.data.id);
        const list = (res.data || []).map(m => ({
            id: m.id,
            content: m.content,
            ownerName: m.owner_name || '俄华用户',
            time: formatRelativeTime(m.created_at),
        }));
        this.setData({ messages: list });
    },

    async ensureLogin() {
        if (this.data.signedIn) return true;
        try {
            const session = await wechatLogin();
            getApp().resetSession();
            getApp().globalData.user = session ? session.user : null;
            this._uid = session && session.user ? session.user.id : null;
            this.setData({ signedIn: !!session });
            return !!session;
        } catch (e) {
            wx.showToast({ title: '请先在微信中登录', icon: 'none' });
            return false;
        }
    },

    async onToggleFavorite() {
        const ok = await this.ensureLogin();
        if (!ok) return;
        if (this.data.favoriting) return;
        this.setData({ favoriting: true });
        const res = this.data.isFavorited
            ? await store.removeFavorite(this.data.id)
            : await store.addFavorite(this.data.id);
        this.setData({ favoriting: false });
        if (res.error) {
            wx.showToast({ title: store.errMessage(res.error, '操作失败'), icon: 'none' });
            return;
        }
        this.setData({ isFavorited: !this.data.isFavorited });
        wx.showToast({ title: this.data.isFavorited ? '已收藏' : '已取消收藏', icon: 'none' });
    },

    copyWechat() {
        const wechat = this.data.post && this.data.post.wechat;
        if (!wechat) return;
        wx.setClipboardData({ data: wechat });
    },

    onMsgInput(e) {
        this.setData({ msgContent: e.detail.value });
    },

    async onSendMessage() {
        const content = this.data.msgContent.trim();
        if (!content) {
            wx.showToast({ title: '请输入留言内容', icon: 'none' });
            return;
        }
        const ok = await this.ensureLogin();
        if (!ok) return;
        this.setData({ msgSubmitting: true });
        const res = await store.createMessage(this.data.id, content);
        this.setData({ msgSubmitting: false });
        if (res.error) {
            wx.showToast({ title: store.errMessage(res.error, '留言失败'), icon: 'none' });
            return;
        }
        this.setData({ msgContent: '' });
        await this.loadMessages();
    },

    onRetry() {
        this.loadPost();
    },

    onShareAppMessage() {
        const p = this.data.post;
        return {
            title: p ? p.title : '俄华同城供求',
            path: '/pages/detail/detail?id=' + this.data.id,
        };
    },
});
