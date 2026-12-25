// 数据访问层：所有云数据库/云存储读写都在这里。owner 由服务端 DEFAULT auth.uid() 与 RLS 决定，
// 客户端不传 owner_id。所有函数返回 { data, error }，不抛异常。
const { cloud } = require('./cloud');

const POSTS_COLS = 'id,owner_id,owner_name,city,type,category,title,detail,images,wechat,validity_days,expires_at,status,is_top,created_at';

function nowISO() {
    return new Date().toISOString();
}

function errMessage(error, fallback) {
    if (!error) return null;
    return error.message || fallback || '操作失败';
}

function mimeOf(ext) {
    if (ext === 'png') return 'image/png';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'webp') return 'image/webp';
    return 'image/jpeg';
}

function notFoundOrForbidden(message) {
    return { code: 'NOT_FOUND_OR_FORBIDDEN', message };
}

// ---------- 帖子 ----------

async function listPosts(options) {
    const opts = options || {};
    const page = opts.page || 1;
    const pageSize = opts.pageSize || 10;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = cloud.database
        .from('posts')
        .select(POSTS_COLS, { count: 'exact' })
        .eq('city', opts.city)
        .eq('status', 'published')
        .gt('expires_at', nowISO())
        .order('is_top', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, to);
    if (opts.type) query = query.eq('type', opts.type);
    if (opts.category) query = query.eq('category', opts.category);

    const { data, count, error } = await query;
    return { data: data || [], count: count || 0, error };
}

async function getPost(id) {
    const { data, error } = await cloud.database
        .from('posts')
        .select(POSTS_COLS)
        .eq('id', id)
        .maybeSingle();
    return { data, error };
}

async function createPost(payload) {
    const session = await currentSession();
    const row = {
        city: payload.city,
        type: payload.type,
        category: payload.category,
        title: payload.title,
        detail: payload.detail || '',
        images: payload.images || [],
        wechat: payload.wechat || '',
        validity_days: payload.validity_days,
        expires_at: new Date(Date.now() + payload.validity_days * 86400000).toISOString(),
        owner_name: (session && session.user && session.user.name) || null,
    };
    const { data, error } = await cloud.database.from('posts').insert(row).select();
    return { data: (data && data[0]) || null, error };
}

async function updatePost(id, patch) {
    const { data, error } = await cloud.database
        .from('posts')
        .update(patch)
        .eq('id', id)
        .select();
    const rows = data || [];
    if (rows.length === 0 && !error) {
        return { data: null, error: notFoundOrForbidden('没有保存成功，这条记录可能已被删除或无权修改') };
    }
    return { data: rows[0] || null, error };
}

async function removePost(id) {
    const { data, error } = await cloud.database
        .from('posts')
        .delete()
        .eq('id', id)
        .select();
    const rows = data || [];
    if (rows.length === 0 && !error) {
        return { data: null, error: notFoundOrForbidden('没有删除成功，这条记录可能已被删除或无权操作') };
    }
    return { data: rows.length, error };
}

async function listMyPosts() {
    const session = await currentSession();
    if (!session) return { data: [], error: null };
    const { data, error } = await cloud.database
        .from('posts')
        .select(POSTS_COLS)
        .eq('owner_id', session.user.id)
        .order('created_at', { ascending: false });
    return { data: data || [], error };
}

// ---------- 收藏 ----------

async function listFavoritePostIds() {
    const session = await currentSession();
    if (!session) return [];
    const { data, error } = await cloud.database.from('favorites').select('post_id');
    if (error) return [];
    return (data || []).map(f => f.post_id);
}

async function addFavorite(postId) {
    const session = await currentSession();
    if (!session) return { data: null, error: { message: '请先登录后再收藏' } };
    const { data, error } = await cloud.database.from('favorites').insert({ post_id: postId }).select();
    return { data, error };
}

async function removeFavorite(postId) {
    const session = await currentSession();
    if (!session) return { data: null, error: { message: '请先登录后再操作' } };
    const { data, error } = await cloud.database
        .from('favorites')
        .delete()
        .eq('post_id', postId)
        .select();
    return { data, error };
}

async function listMyFavorites() {
    const session = await currentSession();
    if (!session) return { data: [], error: null };
    const { data: favs, error } = await cloud.database
        .from('favorites')
        .select('post_id')
        .order('created_at', { ascending: false });
    if (error) return { data: [], error };
    const ids = (favs || []).map(f => f.post_id);
    if (ids.length === 0) return { data: [], error: null };
    const { data: posts, error: err2 } = await cloud.database
        .from('posts')
        .select(POSTS_COLS)
        .in('id', ids);
    const map = {};
    (posts || []).forEach(p => { map[p.id] = p; });
    const ordered = ids.map(id => map[id]).filter(Boolean);
    return { data: ordered, error: err2 };
}

// ---------- 留言 ----------

async function listMessages(postId) {
    const { data, error } = await cloud.database
        .from('messages')
        .select('id,owner_id,owner_name,post_id,content,created_at')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });
    return { data: data || [], error };
}

async function createMessage(postId, content) {
    const session = await currentSession();
    if (!session) return { data: null, error: { message: '请先登录后再留言' } };
    const row = {
        post_id: postId,
        content,
        owner_name: (session.user && session.user.name) || null,
    };
    const { data, error } = await cloud.database.from('messages').insert(row).select();
    return { data: (data && data[0]) || null, error };
}

// ---------- 公告 ----------

async function listAnnouncements(city) {
    const { data, error } = await cloud.database
        .from('announcements')
        .select('id,city,title,content,created_at')
        .eq('city', city)
        .order('created_at', { ascending: false })
        .limit(5);
    return { data: data || [], error };
}

// ---------- 图片 ----------

async function currentSession() {
    const { data: session, error } = await cloud.auth.getSession();
    if (error) return null;
    return session;
}

// 把临时文件路径上传到 shared/<ownerUid>/posts/，返回存储路径数组。
async function uploadPostImages(tempPaths) {
    const session = await currentSession();
    if (!session) return { paths: [], error: { message: '请先登录后再上传图片' } };
    const uid = session.user.id;
    const fs = wx.getFileSystemManager();
    const paths = [];
    for (let i = 0; i < tempPaths.length; i++) {
        const tp = tempPaths[i];
        try {
            const buffer = fs.readFileSync(tp);
            const ext = String(tp).split('.').pop().toLowerCase() || 'jpg';
            const rel = 'posts/' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 100000) + '.' + ext;
            const path = cloud.storage.sharedPath(uid, rel);
            const { error } = await cloud.storage.upload(path, buffer, { contentType: mimeOf(ext) });
            if (error) continue;
            paths.push(path);
        } catch (err) {
            // 单张失败跳过，不阻断其余图片。
        }
    }
    return { paths, error: null };
}

// 批量签名图片路径，返回与输入同序的 URL 数组（失败返回空串）。
async function signImages(paths) {
    if (!paths || paths.length === 0) return [];
    try {
        const { data, error } = await cloud.storage.createSignedUrls(paths, 3600);
        if (error) return [];
        return (data || []).map(item => (item && (item.signedUrl || item.signedURL)) || '');
    } catch (err) {
        return [];
    }
}

module.exports = {
    listPosts,
    getPost,
    createPost,
    updatePost,
    removePost,
    listMyPosts,
    listFavoritePostIds,
    addFavorite,
    removeFavorite,
    listMyFavorites,
    listMessages,
    createMessage,
    listAnnouncements,
    uploadPostImages,
    signImages,
    errMessage,
};
