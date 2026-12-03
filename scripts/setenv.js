const { writeFile, readFileSync } = require('fs');
const { resolve } = require('path');
require('dotenv').config({ path: '.env' });

const environments = ['DEV', 'PROD'];

// Variables with a per-environment suffix, e.g. PK_API_URL_DEV / PK_API_URL_PROD
const variables = ['PK_API_URL', 'PK_SSO_URL'];

// Variables with a single value shared across environments, e.g. PK_RANDOM_BG_URL
const plainVariables = ['PK_RANDOM_BG_URL'];

const paths = {
  DEV: './src/environments/environment.development.ts',
  PROD: './src/environments/environment.ts',
};

const packageJson = readFileSync(resolve(__dirname, '..', 'package.json'));
const version = JSON.parse(packageJson).version;

environments.forEach(env => {
  const isProd = env === 'PROD';
  let variableList = '';
  variables.forEach(key => {
    variableList += `  ${key}: '${process.env[key + '_' + env]}',\n`;
  });
  plainVariables.forEach(key => {
    variableList += `  ${key}: '${process.env[key]}',\n`;
  });
  const content = `
export const environment = {
  production: ${isProd},
  version: '${version}',
${variableList}
}
  `;
  writeFile(paths[env], content, err => {
    if (err) {
      console.log(`[setenv] Error while setting frontend ${env} environment variables:`, err);
      return;
    }
    console.log(`[setenv] Wrote ${env} environment variables to ${paths[env]}`);
  });
});
