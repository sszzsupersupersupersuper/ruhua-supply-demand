// 单一云客户端：所有页面共用同一个实例。endpoint/publishableKey 来自 publicConfig，
// 不可硬编码、不可从其他来源推导；wx 注入诊断适配器用于真机失败日志。
const { createMiniProgramWorkBuddyCloud } = require('@tencent-ai/workbuddy-cloud-sdk/miniprogram');
const { createDiagnosticWx } = require('./workbuddy-cloud-diagnostics');

const cloud = createMiniProgramWorkBuddyCloud({
    endpoint: 'https://mp-api.app.workbuddy.host',
    publishableKey: 'wbpk_6niUas90vxBhpJB1OkzUu0_3W8nk4Xz6IXEyypz4i13GCDXnLvmtImF',
    workBuddyOAuthClientId: 'cb_jq6QyEPkOkJXPcpz0JxS_wbapp_6niUas90vxBhpJB1OkzUu0',
    wx: createDiagnosticWx(wx),
});

module.exports = { cloud };
