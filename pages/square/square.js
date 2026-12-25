const store = require('../../utils/store');
const {
    getCurrentCity, TYPE_LABEL, DEMAND_CATEGORIES, SUPPLY_CATEGORIES,
} = require('../../utils/cities');
const { consumeSquareFilter } = require('../../utils/nav');
const { formatRelativeTime } = require('../../utils/format');

const PAGE_SIZE = 10;

Page({
    data: {
        city: '',
        types: [
            { key: '', label: '全部' },
            { key: 'supply', label: '供' },
            { key: 'demand', label: '求' },
        ],
        type: '',
        category: '',
        categoryChips: [],
        posts: [],
        page: 1,
        hasMore: true,
        loading: false,
        error: '',
        initialized: false,
    },

    onShow() {
        const city = getCurrentCity();
        if (!city) {
            wx.navigateTo({ url: '/pages/city-select/city-select?force=1' });
            return;
        }
        const filter = consumeSquareFilter();
        const patch = { city };
        if (filter) {
            patch.type = filter.type || '';
            patch.category = filter.category || '';
        }
        patch.categoryChips = this.buildCategoryChips(patch.type !== undefined ? patch.type : this.data.type);
        this.setData(patch);
        this.reload();
    },

    buildCategoryChips(type) {
        let cats;
        if (type === 'supply') cats = SUPPLY_CATEGORIES;
        else if (type === 'demand') cats = DEMAND_CATEGORIES;
        else cats = DEMAND_CATEGORIES.concat(SUPPLY_CATEGORIES).filter((v, i, a) => a.indexOf(v) === i);
        return [{ label: '全部', value: '' }].concat(cats.map(c => ({ label: c, value: c })));
    },

    onTypeTap(e) {
        const type = e.currentTarget.dataset.key;
        this.setData({
            type,
            category: '',
            categoryChips: this.buildCategoryChips(type),
        });
        this.reload();
    },

    onCategoryTap(e) {
        const category = e.currentTarget.dataset.value;
        this.setData({ category });
        this.reload();
    },

    async reload() {
        this.setData({ loading: true, error: '', page: 1, hasMore: true, posts: [] });
        await this.loadPage(1);
        this.setData({ loading: false, initialized: true });
    },

    async loadPage(page) {
        const { city, type, category } = this.data;
        const res = await store.listPosts({ city, type, category, page, pageSize: PAGE_SIZE });
        if (res.error) {
            this.setData({ error: store.errMessage(res.error, '加载失败'), hasMore: false });
            return;
        }
        let rows = res.data || [];
        if (rows.length) {
            await this.attachCovers(rows);
        }
        const decorated = rows.map(p => this.decoratePost(p));
        const posts = page === 1 ? decorated : this.data.posts.concat(decorated);
        this.setData({
            posts,
            page,
            count: res.count || 0,
            hasMore: posts.length < (res.count || 0),
            error: '',
        });
    },

    async onReachBottom() {
        if (this.data.loading || !this.data.hasMore || this.data.error) return;
        this.setData({ loading: true });
        await this.loadPage(this.data.page + 1);
        this.setData({ loading: false });
    },

    async onPullDownRefresh() {
        await this.reload();
        wx.stopPullDownRefresh();
    },

    decoratePost(p) {
        return {
            id: p.id,
            title: p.title,
            category: p.category,
            detail: p.detail,
            city: p.city,
            type: p.type,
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

    openPost(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
    },

    goPublish() {
        wx.switchTab({ url: '/pages/publish/publish' });
    },
});
