import {readFileSync,writeFileSync} from 'node:fs';
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
writeFileSync(new URL('../src/app/core/version.ts',import.meta.url),`// Generated from package.json. Do not edit.\nexport const APP_VERSION = ${JSON.stringify(pkg.version)};\n`);
