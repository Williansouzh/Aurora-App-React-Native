import { Platform } from 'react-native';

// A URL da API pode ser definida por ambiente sem editar este arquivo:
//   EXPO_PUBLIC_API_URL=https://api.exemplo.com  (recomendado p/ produção, sempre HTTPS)
//
// Em dev local, ajuste o fallback abaixo para o IP da sua máquina (ifconfig / ip addr).
// No emulador Android, 10.0.2.2 aponta para o localhost da máquina host.
const ENV_URL = process.env.EXPO_PUBLIC_API_URL?.trim();

const DEV_FALLBACK =
  Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://192.168.1.112:8080';

export const API_BASE_URL = ENV_URL && ENV_URL.length > 0 ? ENV_URL : DEV_FALLBACK;

// HTTP só é tolerado em desenvolvimento. Em produção a API precisa ser HTTPS
// porque o app trata dados sensíveis (diário, fotos, finanças).
if (!__DEV__ && API_BASE_URL.startsWith('http://')) {
  console.warn('[Aurora] API_BASE_URL inseguro (http) em build de produção. Use HTTPS.');
}
