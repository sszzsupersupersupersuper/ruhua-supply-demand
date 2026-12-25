const store = require('../../utils/store');
const {
    getCurrentCity, DEMAND_CATEGORIES, SUPPLY_CATEGORIES, TYPE_LABEL,
} = require('../../utils/cities');
const { setSquareFilter } = require('../../utils/nav');
const { formatRelativeTime, formatDate } = require('../../utils/format');

Page({
    data: {
        city: '',
        loading: true,
        error: '',
        announcements: [],
        recent: [],
        demandCategories: DEMAND_CATEGORIES,
        supplyCategories: SUPPLY_CATEGORIES,
    },

    onShow() {
        this.restore();
    },

    async restore() {
        const city = getCurrentCity();
        if (!city) {
            wx.navigateTo({ url: '/pages/city-select/city-select?force=1' });
            return;
        }
        this.setData({ city });
        await this.loadAll();
    },

    async loadAll() {
        this.setData({ loading: true, error: '' });
        const city = getCurrentCity();
        const annRes = await store.listAnnouncements(city);
        const recentRes = await store.listPosts({ city, page: 1, pageSize: 5 });
        let recent = recentRes.data || [];
        if (recent.length) {
            await this.decorateCovers(recent);
        }
        const error = (annRes.error && annRes.error.message)
            || (recentRes.error && recentRes.error.message)
            || '';
        this.setData({
            loading: false,
            error,
            announcements: (annRes.data || []).map(a => ({
                id: a.id, title: a.title, content: a.content, time: formatDate(a.created_at),
            })),
            recent: recent.map(p => this.decoratePost(p)),
        });
    },

    decoratePost(p) {
        return {
            id: p.id,
            title: p.title,
            category: p.category,
            detail: p.detail,
            type: p.type,
            typeLabel: TYPE_LABEL[p.type] || '',
            time: formatRelativeTime(p.created_at),
            cover: p.cover || '',
        };
    },

    async decorateCovers(posts) {
        const paths = posts.map(p => (p.images && p.images[0]) || '').filter(Boolean);
        const urls = await store.signImages(paths);
        const map = {};
        paths.forEach((path, i) => { map[path] = urls[i] || ''; });
        posts.forEach(p => { p.cover = map[(p.images && p.images[0]) || ''] || ''; });
    },

    switchCity() {
        wx.navigateTo({ url: '/pages/city-select/city-select' });
    },

    openPost(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
    },

    openCategory(e) {
        const type = e.currentTarget.dataset.type;
        const category = e.currentTarget.dataset.category;
        setSquareFilter({ type, category });
        wx.switchTab({ url: '/pages/square/square' });
    },

    openSquare() {
        setSquareFilter(null);
        wx.switchTab({ url: '/pages/square/square' });
    },

    onRetry() {
        this.loadAll();
    },
});
