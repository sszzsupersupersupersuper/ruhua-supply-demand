// 展示格式化工具：相对时间、日期、帖子状态标签。全部为纯函数，供页面 JS 预计算后放入 data。

function pad(n) {
    return n < 10 ? '0' + n : '' + n;
}

function formatRelativeTime(iso) {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    const now = Date.now();
    const diff = now - t;
    if (diff < 0) return '刚刚';
    const min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚';
    if (min < 60) return min + ' 分钟前';
    const h = Math.floor(min / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d < 30) return d + ' 天前';
    const mo = Math.floor(d / 30);
    if (mo < 12) return mo + ' 个月前';
    return Math.floor(mo / 12) + ' 年前';
}

function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function postStatusLabel(post) {
    if (!post) return '';
    if (post.status === 'published') {
        if (post.expires_at && new Date(post.expires_at).getTime() < Date.now()) return '已过期';
        return '展示中';
    }
    if (post.status === 'expired') return '已过期';
    if (post.status === 'archived') return '已下架';
    return post.status || '';
}

module.exports = { formatRelativeTime, formatDate, postStatusLabel };
