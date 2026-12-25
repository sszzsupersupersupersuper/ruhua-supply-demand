const store = require('../../utils/store');
const { wechatLogin, ensureSignedIn } = require('../../utils/auth');
const {
    getCurrentCity, DEMAND_CATEGORIES, SUPPLY_CATEGORIES, VALIDITY_OPTIONS,
} = require('../../utils/cities');

Page({
    data: {
        city: '',
        authState: 'checking',
        loggingIn: false,
        loginError: '',
        type: 'supply',
        categories: SUPPLY_CATEGORIES,
        categoryIndex: -1,
        title: '',
        detail: '',
        images: [],
        wechat: '',
        validityLabels: VALIDITY_OPTIONS.map(o => o.label),
        validityOptions: VALIDITY_OPTIONS,
        validityIndex: 2,
        submitting: false,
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
        const session = await ensureSignedIn();
        this.setData({ authState: session ? 'signed-in' : 'signed-out' });
    },

    async onLogin() {
        this.setData({ loggingIn: true, loginError: '' });
        try {
            const session = await wechatLogin();
            getApp().resetSession();
            getApp().globalData.user = session ? session.user : null;
            this.setData({ authState: 'signed-in' });
        } catch (e) {
            this.setData({ authState: 'signed-out', loginError: (e && e.message) || '登录失败' });
        }
        this.setData({ loggingIn: false });
    },

    onTypeTap(e) {
        const type = e.currentTarget.dataset.key;
        if (type === this.data.type) return;
        this.setData({
            type,
            categories: type === 'supply' ? SUPPLY_CATEGORIES : DEMAND_CATEGORIES,
            categoryIndex: -1,
        });
    },

    onCategoryChange(e) {
        this.setData({ categoryIndex: Number(e.detail.value) });
    },

    onTitleInput(e) {
        this.setData({ title: e.detail.value });
    },

    onDetailInput(e) {
        this.setData({ detail: e.detail.value });
    },

    onWechatInput(e) {
        this.setData({ wechat: e.detail.value });
    },

    onValidityChange(e) {
        this.setData({ validityIndex: Number(e.detail.value) });
    },

    chooseImages() {
        const remain = 9 - this.data.images.length;
        if (remain <= 0) {
            wx.showToast({ title: '最多 9 张图片', icon: 'none' });
            return;
        }
        wx.chooseImage({
            count: remain,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: (res) => {
                const next = this.data.images.concat(res.tempFilePaths).slice(0, 9);
                this.setData({ images: next });
            },
        });
    },

    removeImage(e) {
        const idx = e.currentTarget.dataset.idx;
        const images = this.data.images.slice();
        images.splice(idx, 1);
        this.setData({ images });
    },

    previewImage(e) {
        const current = e.currentTarget.dataset.src;
        wx.previewImage({ current, urls: this.data.images });
    },

    async onSubmit() {
        const { title, categoryIndex, type, city, detail, images, wechat, validityOptions, validityIndex } = this.data;
        if (!title.trim()) {
            wx.showToast({ title: '请填写标题', icon: 'none' });
            return;
        }
        if (categoryIndex < 0) {
            wx.showToast({ title: '请选择分类', icon: 'none' });
            return;
        }
        this.setData({ submitting: true });
        wx.showLoading({ title: '发布中…' });

        let imagePaths = [];
        if (images.length) {
            const up = await store.uploadPostImages(images);
            imagePaths = up.paths || [];
            if (up.error) {
                wx.hideLoading();
                this.setData({ submitting: false });
                wx.showToast({ title: up.error.message || '图片上传失败', icon: 'none' });
                return;
            }
        }

        const res = await store.createPost({
            city,
            type,
            category: this.data.categories[categoryIndex],
            title: title.trim(),
            detail: detail.trim(),
            images: imagePaths,
            wechat: wechat.trim(),
            validity_days: validityOptions[validityIndex].days,
        });

        wx.hideLoading();
        this.setData({ submitting: false });

        if (res.error) {
            wx.showToast({ title: store.errMessage(res.error, '发布失败'), icon: 'none' });
            return;
        }
        wx.showToast({ title: '发布成功', icon: 'success' });
        this.setData({
            title: '', detail: '', images: [], wechat: '', categoryIndex: -1,
        });
        setTimeout(() => {
            wx.switchTab({ url: '/pages/square/square' });
        }, 800);
    },
});
