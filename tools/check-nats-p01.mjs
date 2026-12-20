import {checkNatsContent} from './check-nats-content.mjs';

const scope = new URL('../docs/ru/03-content/nats/NEXUS_NATS_P01_SCOPE.json', import.meta.url);
console.log(JSON.stringify(checkNatsContent(scope)));
