// 城市与分类配置。城市列表与分类可按需增删；后台城市/分类自定义管理属后续能力，当前以前端配置为准。

const CITIES = [
    { name: '哈巴罗夫斯克' },
    { name: '海参崴' },
    { name: '莫斯科' },
    { name: '圣彼得堡' },
    { name: '伊尔库茨克' },
    { name: '新西伯利亚' },
    { name: '布拉戈维申斯克' },
    { name: '叶卡捷琳堡' },
    { name: '乌兰乌德' },
    { name: '赤塔' },
    { name: '喀山' },
    { name: '车里雅宾斯克' },
];

// 【求】需求板块分类
const DEMAND_CATEGORIES = [
    '求职应聘',
    '房屋求租',
    '二手设备/车辆求购',
    '翻译代办求助',
    '货运物流找车',
    '项目融资合伙',
];

// 【供】供应板块分类
const SUPPLY_CATEGORIES = [
    '招工招聘',
    '房屋厂房出租',
    '二手设备车辆出售',
    '本地化专业服务',
    '货源项目供应',
];

const TYPE_LABEL = { supply: '供', demand: '求' };

const VALIDITY_OPTIONS = [
    { label: '7 天', days: 7 },
    { label: '15 天', days: 15 },
    { label: '30 天', days: 30 },
];

const CITY_KEY = 'ruhua_current_city';

function getCurrentCity() {
    return wx.getStorageSync(CITY_KEY) || '';
}

function setCurrentCity(city) {
    wx.setStorageSync(CITY_KEY, city);
}

function hasCurrentCity() {
    return !!getCurrentCity();
}

module.exports = {
    CITIES,
    DEMAND_CATEGORIES,
    SUPPLY_CATEGORIES,
    TYPE_LABEL,
    VALIDITY_OPTIONS,
    getCurrentCity,
    setCurrentCity,
    hasCurrentCity,
};
