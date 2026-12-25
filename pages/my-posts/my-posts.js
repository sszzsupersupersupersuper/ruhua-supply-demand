const store = require('../../utils/store');
const { wechatLogin, ensureSignedIn } = require('../../utils/auth');
const { TYPE_LABEL } = require('../../utils/cities');
const { formatRelativeTime, postStatusLabel } = require('../../utils/format');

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
        const res = await store.listMyPosts();
        this.setData({
            loading: false,
            error: store.errMessage(res.error, ''),
            posts: (res.data || []).map(p => this.decorate(p)),
        });
    },

    decorate(p) {
        return {
            id: p.id,
            title: p.title,
            category: p.category,
            validity_days: p.validity_days || 30,
            typeLabel: TYPE_LABEL[p.type] || '',
            status: postStatusLabel(p),
            time: formatRelativeTime(p.created_at),
        };
    },

    async onRefresh(e) {
        const id = e.currentTarget.dataset.id;
        const post = this.data.posts.find(x => x.id === id);
        if (!post) return;
        const days = post.validity_days;
        const res = await store.updatePost(id, {
            status: 'published',
            expires_at: new Date(Date.now() + days * 86400000).toISOString(),
        });
        if (res.error) {
            wx.showToast({ title: store.errMessage(res.error, '刷新失败'), icon: 'none' });
            return;
        }
        wx.showToast({ title: '已刷新', icon: 'success' });
        await this.load();
    },

    onDelete(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '删除帖子',
            content: '删除后不可恢复，确定删除这条帖子吗？',
            confirmColor: '#c62828',
            success: async (r) => {
                if (!r.confirm) return;
                const res = await store.removePost(id);
                if (res.error) {
                    wx.showToast({ title: store.errMessage(res.error, '删除失败'), icon: 'none' });
                    return;
                }
                wx.showToast({ title: '已删除', icon: 'success' });
                await this.load();
            },
        });
    },

    openPost(e) {
        wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
    },
});
