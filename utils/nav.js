// 跨 tab 页传递筛选条件：switchTab 不能带 query，用一次性模块变量传递。
let pendingSquareFilter = null;

function setSquareFilter(filter) {
    pendingSquareFilter = filter || null;
}

function consumeSquareFilter() {
    const f = pendingSquareFilter;
    pendingSquareFilter = null;
    return f;
}

module.exports = { setSquareFilter, consumeSquareFilter };
