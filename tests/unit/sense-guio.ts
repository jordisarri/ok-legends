// Importa'l a les proves que no volen les interrupcions dels esdeveniments de guió (core/EsdevenimentsGuio.ts): els duels s'obren a l'instant.
import { CONFIG } from '../../src/core/rt';
CONFIG.esdeveniments_guio.value = 0;
