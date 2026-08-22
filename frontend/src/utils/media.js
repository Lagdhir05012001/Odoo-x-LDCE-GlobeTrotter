const API_HOST = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const getMediaUrl = (source) => {
  if (!source) return '';
  if (/^(https?:|data:|blob:)/i.test(source)) return source;
  return `${API_HOST}${source.startsWith('/') ? source : `/${source}`}`;
};
