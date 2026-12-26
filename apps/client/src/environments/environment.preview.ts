import { environment as productionEnvironment } from './environment.prod';

export const environment = {
  ...productionEnvironment,
  browserApi: '/preview-api/',
};
