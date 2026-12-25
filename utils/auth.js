// 微信一键登录 + 会话读取。微信登录通过 wx.login 拿 code，再 signInWithWechat 换 WorkBuddy 会话，
// 建立身份（openid）无需用户额外授权；昵称/头像需单独授权，此处不采集。
const { cloud } = require('./cloud');

function wechatLogin() {
    return new Promise((resolve, reject) => {
        wx.login({
            success: async ({ code }) => {
                try {
                    const appid = wx.getAccountInfoSync().miniProgram.appId;
                    const { data: session, error } = await cloud.auth.signInWithWechat(code, appid);
                    if (error) {
                        reject(error);
                        return;
                    }
                    resolve(session);
                } catch (err) {
                    console.error('[WorkBuddy Cloud] login failed', JSON.stringify({
                        stage: 'wechat-login-handler',
                        message: (err && err.message) ? err.message : '微信登录失败，请重试',
                    }));
                    reject(err);
                }
            },
            fail(err) {
                console.error('[WorkBuddy Cloud] login failed', JSON.stringify({
                    stage: 'wx.login',
                    message: (err && err.errMsg) ? err.errMsg : '微信登录失败',
                }));
                reject(new Error((err && err.errMsg) || '微信登录失败'));
            },
        });
    });
}

// 读取当前会话；无会话时尝试静默微信登录。返回 CloudSession 或 null。
async function ensureSignedIn() {
    const { data: session, error } = await cloud.auth.getSession();
    if (error || !session) {
        try {
            return await wechatLogin();
        } catch (err) {
            return null;
        }
    }
    return session;
}

module.exports = { wechatLogin, ensureSignedIn };
