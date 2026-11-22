// Open-Meteo is a public weather service. Class partner APIs are pending.
const coordinates = {
  pangalengan: [-7.1765, 107.5682],
  ciwidey: [-7.0921, 107.4608],
  coblong: [-6.8842, 107.6145],
  sukajadi: [-6.8986, 107.5989],
};

const PartnerApiService = {
  async getLocalEnvironmentInfo(district = '') {
    const key = district
      .trim()
      .toLowerCase()
      .replace(/^kec(?:amatan|\.)?\s+/, '');
    const coords = Object.hasOwn(coordinates, key) ? coordinates[key] : null;
    if (!coords) return { temperatureC: null };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast?latitude=' +
        coords[0] +
        '&longitude=' +
        coords[1] +
        '&current=temperature_2m';
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return { temperatureC: null };
      const weather = await response.json();
      const temperature = weather.current?.temperature_2m;
      return { temperatureC: Number.isFinite(temperature) ? temperature : null };
    } catch {
      return { temperatureC: null };
    } finally {
      clearTimeout(timer);
    }
  },
};

export default PartnerApiService;
