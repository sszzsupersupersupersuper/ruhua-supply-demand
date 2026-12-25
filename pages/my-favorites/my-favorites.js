const store = require('../../utils/store');
const { wechatLogin, ensureSignedIn } = require('../../utils/auth');
const { TYPE_LABEL } = require('../../utils/cities');
const { formatRelativeTime } = require('../../utils/format');

Page({
    data: {
        authState: 'checking',
        loggingIn: false,
        loading: false,
        error: '',
        posts: [],
    },

    onShow() {
        this.restore();
    },

    async restore() {
        const session = await ensureSignedIn();
        if (!session) {
            this.setData({ authState: 'signed-out', posts: [] });
            return;
        }
        this.setData({ authState: 'signed-in' });
        await this.load();
    },

    async onLogin() {
        this.setData({ loggingIn: true });
        try {
            const session = await wechatLogin();
            getApp().resetSession();
            if (session) {
                this.setData({ authState: 'signed-in' });
                await this.load();
            } else {
                this.setData({ authState: 'signed-out' });
            }
        } catch (e) {
            this.setData({ authState: 'signed-out' });
        }
        this.setData({ loggingIn: false });
    },

    async load() {
        this.setData({ loading: true, error: '' });
        const res = await store.listMyFavorites();
        let posts = res.data || [];
        if (posts.length) {
            await this.attachCovers(posts);
        }
        this.setData({
            loading: false,
            error: store.errMessage(res.error, ''),
            posts: posts.map(p => this.decorate(p)),
        });
    },

    decorate(p) {
        return {
            id: p.id,
            title: p.title,
            category: p.category,
            detail: p.detail,
            city: p.city,
            typeLabel: TYPE_LABEL[p.type] || '',
            time: formatRelativeTime(p.created_at),
            cover: p.cover || '',
        };
    },

    async attachCovers(posts) {
        const paths = posts.map(p => (p.images && p.images[0]) || '').filter(Boolean);
        const urls = await store.signImages(paths);
        const map = {};
        paths.forEach((path, i) => { map[path] = urls[i] || ''; });
        posts.forEach(p => { p.cover = map[(p.images && p.images[0]) || ''] || ''; });
    },

    async onRemove(e) {
        const id = e.currentTarget.dataset.id;
        const res = await store.removeFavorite(id);
        if (res.error) {
            wx.showToast({ title: store.errMessage(res.error, '取消收藏失败'), icon: 'none' });
            return;
        }
        wx.showToast({ title: '已取消收藏', icon: 'none' });
        await this.load();
    },

    openPost(e) {
        wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
    },
});
