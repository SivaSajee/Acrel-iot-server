import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 10000 });

export const fetchLatest      = (gatewayId, deviceId) =>
  api.get('/readings/latest', { params: { gatewayId, deviceId } }).then(r => r.data);

export const fetchReadings    = (params) =>
  api.get('/readings', { params }).then(r => r.data);

export const fetchStats       = (params) =>
  api.get('/readings/stats', { params }).then(r => r.data);

export const fetchDevices     = () =>
  api.get('/devices').then(r => r.data);

export const fetchDevice      = (gatewayId) =>
  api.get(`/devices/${gatewayId}`).then(r => r.data);

export const patchDevice      = (gatewayId, body) =>
  api.patch(`/devices/${gatewayId}`, body).then(r => r.data);

export const fetchDeviceTypes = () =>
  api.get('/device-types').then(r => r.data);

export const fetchDeviceType  = (typeId) =>
  api.get(`/device-types/${typeId}`).then(r => r.data);
