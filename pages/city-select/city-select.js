const { CITIES, getCurrentCity, setCurrentCity } = require('../../utils/cities');

Page({
    data: {
        cities: CITIES,
        current: '',
    },

    onLoad() {
        this.setData({ current: getCurrentCity() });
    },

    onSelect(e) {
        const name = e.currentTarget.dataset.name;
        setCurrentCity(name);
        wx.navigateBack();
    },
});
